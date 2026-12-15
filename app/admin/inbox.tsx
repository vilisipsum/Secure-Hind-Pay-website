import Link from "next/link";
import { z } from "zod";
import { type Session } from "@/lib/admin/access";
import { loadInbox } from "@/lib/admin/inbox";
import { adminURL, formatTime, statuses, type Inbox } from "@/lib/admin/model";
import { estimateDisclaimer } from "@/config/calculator";
import { SaveForm } from "./controls";
import InboxList from "./inbox-list";
import { saveEntry } from "./inbox-actions";

function values(input: Record<string, unknown>) {
  return Object.entries(input)
    .filter(([, v]) => v != null && v !== "")
    .map(([label, value]) => (
      <div key={label}>
        <dt>{label.replaceAll("_", " ").replace(/([A-Z])/g, " $1")}</dt>
        <dd>{typeof value === "object" ? JSON.stringify(value) : String(value)}</dd>
      </div>
    ));
}

export async function InboxView({ session, table, id }: { session: Session; table: Inbox; id: string }) {
  const { db, role } = session;
  if (!z.uuid().safeParse(id).success) {
    const initial = await loadInbox(db, table, { q: "", status: "" });
    return <InboxList key={table} table={table} initial={initial} />;
  }
  const foreignKey = table === "leads" ? "lead_id" : "callback_id";
  const [record, history, notifications] = await Promise.all([
    db.from(table).select("*").eq("id", id).maybeSingle(),
    db
      .from("lead_events")
      .select("id,actor_id,status,notes,created_at")
      .eq(foreignKey, id)
      .order("created_at", { ascending: false }),
    role === "admin"
      ? db
          .from("delivery_log")
          .select("id,channel,state,created_at")
          .eq(foreignKey, id)
          .order("created_at", { ascending: false })
      : null,
  ]);
  if (record.error || history.error) throw new Error("Could not load the request.");
  const back = <Link href={adminURL(table)}>← Return to the inbox</Link>;
  if (!record.data)
    return (
      <section className="ad-box">
        {back}
        <p>This enquiry is unavailable.</p>
      </section>
    );
  const row = record.data;
  return (
    <>
      {back}
      <div className="ad-columns">
        <section className="ad-box">
          <h2>{row.name}</h2>
          <div className="ad-actions">
            <a href={"tel:+91" + row.mobile}>+91 {row.mobile}</a>
            {row.whatsapp && (
              <a href={"https://wa.me/91" + row.whatsapp} target="_blank" rel="noreferrer">
                WhatsApp
              </a>
            )}
            {row.email && <a href={"mailto:" + row.email}>Email</a>}
          </div>
          <dl className="ad-info">
            {values({
              received: formatTime(row.created_at) + " IST",
              email: row.email,
              whatsapp: row.whatsapp,
              preferred_time: row.preferred_time,
              city: row.city,
              pin: row.pin,
              property: row.property_type,
              monthly_bill: row.monthly_bill && "₹" + row.monthly_bill,
              consumption: row.consumption && row.consumption + " kWh",
              solution: row.solution,
              message: row.message,
            })}
          </dl>
          {row.quote && (
            <details>
              <summary>Calculator enquiry</summary>
              <p className="ad-hint">{estimateDisclaimer} Figures were submitted by the customer.</p>
              <dl className="ad-info">{values(row.quote)}</dl>
            </details>
          )}
          <details>
            <summary>Attribution and consent</summary>
            <dl className="ad-info">
              {values({
                source: row.source,
                page: row.page_url,
                campaign: row.utm,
                consent: row.consent_text,
                version: row.consent_version,
                agreed: formatTime(row.consent_at) + " IST",
              })}
            </dl>
          </details>
          {notifications && (
            <details>
              <summary>Notifications</summary>
              <p className="ad-hint">
                An accepted request still requires delivery confirmation from the provider.
              </p>
              {notifications.error ? (
                <p className="ad-error">Could not load notifications.</p>
              ) : !notifications.data.length ? (
                <p>No attempts recorded.</p>
              ) : (
                <ul className="ad-history">
                  {notifications.data.map((entry) => (
                    <li key={entry.id}>
                      {entry.channel} · {entry.state}
                      <small>{formatTime(entry.created_at)} IST</small>
                    </li>
                  ))}
                </ul>
              )}
            </details>
          )}
        </section>
        <section className="ad-box">
          <h2>Follow-up</h2>
          <SaveForm action={saveEntry}>
            <input type="hidden" name="id" value={id} />
            <input type="hidden" name="table" value={table} />
            <input type="hidden" name="version" value={row.updated_at} />
            <label>
              Status
              <select name="status" defaultValue={row.status}>
                {statuses.map((status) => (
                  <option key={status}>{status}</option>
                ))}
              </select>
            </label>
            <label>
              Internal notes
              <textarea name="notes" maxLength={5000} rows={5} defaultValue={row.notes ?? ""} />
            </label>
          </SaveForm>
          <h3>History</h3>
          <ol className="ad-history">
            {history.data.map((entry) => (
              <li key={entry.id}>
                <strong>{entry.status}</strong>
                <p>{entry.notes}</p>
                <small>
                  {formatTime(entry.created_at)} IST{entry.actor_id ? " · " + entry.actor_id : ""}
                </small>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </>
  );
}
