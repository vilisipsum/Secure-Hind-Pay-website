"use server";

import { z } from "zod";
import { AdminError, requireEditor } from "@/lib/admin/access";
import { checkWrite, save, friendlyError } from "@/lib/admin/save";
import { filterSchema, statuses, inboxSchema } from "@/lib/admin/model";
import { inboxQuery, loadInbox, type Results } from "@/lib/admin/inbox";
import { toCSV } from "@/lib/admin/csv";

export async function saveEntry(form: FormData) {
  return save(async (db) => {
    const { table, id, status, notes, version } = z
      .object({
        table: inboxSchema,
        id: z.uuid(),
        status: z.enum(statuses),
        notes: z.string().trim().max(5000),
        version: z.iso.datetime({ offset: true }),
      })
      .parse(Object.fromEntries(form));
    checkWrite(
      await db
        .from(table)
        .update({ status, notes })
        .eq("id", id)
        .eq("updated_at", version)
        .select("id")
        .maybeSingle(),
    );
  });
}

const searchSchema = filterSchema.extend({
  table: inboxSchema,
  page: z.number().int().min(1).max(100000),
});

export async function searchInbox(input: unknown): Promise<Results | { error: string }> {
  try {
    const db = await requireEditor();
    const { table, page, ...filters } = searchSchema.parse(input);
    return await loadInbox(db, table, filters, page);
  } catch (error) {
    return { error: friendlyError(error) };
  }
}

export async function exportInbox(input: unknown) {
  try {
    const db = await requireEditor();
    const { table, ...filters } = filterSchema.extend({ table: inboxSchema }).parse(input);
    const columns = [
      "id",
      "created_at",
      "name",
      "mobile",
      "preferred_time",
      "status",
      "notes",
      ...(table === "leads"
        ? [
            "email",
            "whatsapp",
            "city",
            "pin",
            "property_type",
            "monthly_bill",
            "consumption",
            "solution",
            "message",
            "quote",
          ]
        : []),
      "source",
      "page_url",
      "utm",
      "consent_version",
      "consent_at",
      "consent_text",
    ];
    const rows: Record<string, unknown>[] = [];
    let expected = 0;
    do {
      const { data, count, error } = await inboxQuery(db, table, filters, columns.join(","))
        .range(rows.length, rows.length + 249)
        .returns<Record<string, unknown>[]>();
      if (error || count === null || (expected && expected !== count)) {
        throw new AdminError("The inbox could not be exported. Please retry.");
      }
      if (!count) throw new AdminError("No matching enquiries to export.");
      if (count > 3000) throw new AdminError("Narrow the filter to 3,000 records or fewer.");
      if (!data.length) throw new AdminError("The inbox changed. Retry your export.");
      expected = count;
      rows.push(...data);
    } while (rows.length < expected);
    if (new Set(rows.map((row) => row.id)).size !== expected) {
      throw new AdminError("The inbox changed. Retry your export.");
    }
    const csv = toCSV(columns, rows);
    if (Buffer.byteLength(csv) > 3500000)
      throw new AdminError("This export is too large. Narrow the filter and try again.");
    const { error } = await db.rpc("record_export", { row_count: rows.length, resource: table });
    if (error) throw new AdminError("The export could not be logged. No file was downloaded.");
    return { csv };
  } catch (error) {
    return { error: friendlyError(error) };
  }
}
