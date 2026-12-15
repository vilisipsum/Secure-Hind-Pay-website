"use client";

import Link from "next/link";
import { Download, Search } from "lucide-react";
import { useState, useTransition } from "react";
import { adminURL, formatTime, statuses, type Inbox } from "@/lib/admin/model";
import { type Results } from "@/lib/admin/inbox";
import { exportInbox, searchInbox } from "./inbox-actions";

export default function InboxList({ table, initial }: { table: Inbox; initial: Results }) {
  const [results, setResults] = useState(initial);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const [filters, setFilters] = useState({ q: "", status: "" });
  const [query, setQuery] = useState(filters);
  const dirty = query.q !== filters.q || query.status !== filters.status;
  const select = (page: number) =>
    start(async () => {
      setError("");
      try {
        const result = await searchInbox({ ...query, table, page });
        if ("error" in result) setError(result.error);
        else {
          setFilters(query);
          setResults(result);
        }
      } catch {
        setError("Could not load enquiries. Retry the search.");
      }
    });
  const download = () =>
    start(async () => {
      setError("");
      try {
        const result = await exportInbox({ table, ...filters });
        if (!result.csv) return setError(result.error || "Could not export enquiries.");
        const url = URL.createObjectURL(new Blob([result.csv], { type: "text/csv;charset=utf-8" }));
        const anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = table + "-" + new Date().toISOString().slice(0, 10) + ".csv";
        anchor.click();
        setTimeout(() => URL.revokeObjectURL(url), 60_000);
      } catch {
        setError("Could not download this file. Please try again.");
      }
    });
  const { page, total, rows } = results;
  return (
    <section className="ad-box" aria-label="Inbox">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          select(1);
        }}
      >
        <fieldset disabled={pending} className="ad-actions">
          <label className="ad-grow">
            Search
            <input
              type="search"
              maxLength={80}
              value={query.q}
              autoComplete="off"
              placeholder={table === "leads" ? "Name, mobile, email or city" : "Name or mobile"}
              onChange={(event) => setQuery({ ...query, q: event.target.value })}
            />
          </label>
          <label>
            Status
            <select value={query.status} onChange={(e) => setQuery({ ...query, status: e.target.value })}>
              <option value="">All statuses</option>
              {statuses.map((status) => (
                <option key={status}>{status}</option>
              ))}
            </select>
          </label>
          <button className="ad-button">
            <Search size={17} /> Search
          </button>
          <button
            type="button"
            className="ad-button ad-outline"
            disabled={dirty || !total}
            onClick={download}
          >
            <Download size={17} /> Export CSV
          </button>
        </fieldset>
      </form>
      <p className={error ? "ad-error" : "ad-hint"} role="status">
        {error ||
          (pending
            ? "Working…"
            : dirty
              ? "Apply your search to update the list and export."
              : total +
                " matching " +
                (total === 1 ? "request" : "requests") +
                " · Page " +
                page +
                " · All times in IST")}
      </p>
      {!!rows.length && (
        <div className="ad-table" role="region" aria-label="Search results" tabIndex={0}>
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Mobile</th>
                <th>Status</th>
                <th>{table === "leads" ? "City" : "Call time"}</th>
                <th>Received</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>
                    <Link href={adminURL(table, { id: row.id })} prefetch={false}>
                      {row.name}
                    </Link>
                  </td>
                  <td>
                    <a href={"tel:+91" + row.mobile}>{row.mobile}</a>
                  </td>
                  <td>
                    <span className="ad-tag" data-status={row.status}>
                      {row.status}
                    </span>
                  </td>
                  <td>{row.city || row.preferred_time}</td>
                  <td>{formatTime(row.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="ad-actions">
        <button
          className="ad-button ad-outline"
          type="button"
          disabled={dirty || pending || page === 1}
          onClick={() => select(page - 1)}
        >
          Previous
        </button>
        <button
          className="ad-button ad-outline"
          type="button"
          disabled={dirty || pending || !results.hasMore}
          onClick={() => select(page + 1)}
        >
          Next
        </button>
      </div>
    </section>
  );
}
