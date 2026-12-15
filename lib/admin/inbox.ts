import "server-only";
import { type Database } from "./access";
import { type Inbox, type Filters } from "./model";

export const pageSize = 20;
export type Entry = {
  id: string;
  name: string;
  mobile: string;
  status: string;
  created_at: string;
  preferred_time: string;
  city?: string;
};
export type Results = { rows: Entry[]; total: number; page: number; hasMore: boolean };

export function inboxQuery(db: Database, table: Inbox, filters: Filters, fields: string) {
  let query = db
    .from(table)
    .select(fields, { count: "exact" })
    .order("created_at", { ascending: false })
    .order("id");
  if (filters.q) {
    const columns = table === "leads" ? ["name", "mobile", "email", "city"] : ["name", "mobile"];
    query = query.or(columns.map((col) => col + ".ilike.*" + filters.q + "*").join(","));
  }
  if (filters.status) query = query.eq("status", filters.status);
  return query;
}

export async function loadInbox(db: Database, table: Inbox, filters: Filters, page = 1): Promise<Results> {
  const fields = "id,name,mobile,status,created_at,preferred_time" + (table === "leads" ? ",city" : "");
  const offset = (page - 1) * pageSize;
  const { data, error, count } = await inboxQuery(db, table, filters, fields)
    .range(offset, offset + pageSize - 1)
    .returns<Entry[]>();
  if (error) throw new Error("Could not load enquiries.");
  return { rows: data, total: count ?? 0, page, hasMore: offset + data.length < (count ?? 0) };
}
