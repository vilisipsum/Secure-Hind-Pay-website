import localFont from "next/font/local";
import type { Metadata } from "next";
import { brand, origin } from "@/config/site";
import "./globals.css";
const sora = localFont({
  src: "./fonts/sora-latin-wght-normal.woff2",
  variable: "--font-display",
  weight: "100 800",
  display: "swap",
});
const manrope = localFont({
  src: "./fonts/manrope-latin-wght-normal.woff2",
  variable: "--font-body",
  weight: "200 800",
  display: "swap",
});
export const metadata: Metadata = {
  metadataBase: new URL(origin),
  title: brand,
  applicationName: brand,
  verification: { google: process.env.GOOGLE_SITE_VERIFICATION },
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={sora.variable + " " + manrope.variable}>
      <body>{children}</body>
    </html>
  );
}
