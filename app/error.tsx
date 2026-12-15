"use client";

export default function SiteError({ retry }: { retry: () => void }) {
  return (
    <main className="min-h-screen bg-navy text-white flex flex-col gap-6 items-center justify-center p-8 text-center">
      <h1>We couldn’t load this page.</h1>
      <p>Please check your connection and try again in a moment.</p>
      <button type="button" className="rounded-lg bg-solar text-navy font-bold px-6 py-3" onClick={retry}>
        Try again
      </button>
    </main>
  );
}
