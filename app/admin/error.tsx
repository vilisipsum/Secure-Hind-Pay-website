"use client";

import Link from "next/link";

export default function AdminErrorBoundary() {
  return (
    <main className="ad-login">
      <section className="ad-box">
        <h1>Workspace unavailable</h1>
        <p>We couldn’t load this view. Check your connection and staff access, then try again.</p>
        <div className="ad-actions">
          <button type="button" className="ad-button" onClick={() => window.location.reload()}>
            Try again
          </button>
          <Link href="/admin">Back to overview</Link>
        </div>
      </section>
    </main>
  );
}
