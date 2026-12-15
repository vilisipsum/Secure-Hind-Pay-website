import Link from "next/link";
export default function NotFound() {
  return (
    <main className="min-h-screen bg-navy text-white flex flex-col gap-6 items-center justify-center p-8 text-center">
      <strong className="text-solar text-2xl">404</strong>
      <h1>We couldn’t find that page.</h1>
      <p>Explore rooftop solar or get in touch for help.</p>
      <Link className="rounded-lg bg-solar font-bold px-6 py-3 text-navy" href="/">
        Back to Secure Hind Pay
      </Link>
      <Link className="underline underline-offset-4" href="/contact">
        Contact us
      </Link>
    </main>
  );
}
