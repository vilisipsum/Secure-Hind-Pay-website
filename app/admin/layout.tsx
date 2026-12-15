import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./admin.css";

export const metadata: Metadata = {
  title: { absolute: "Secure Hind Pay · Staff workspace" },
  robots: { index: false, follow: false, noarchive: true },
  referrer: "no-referrer",
};

export const dynamic = "force-dynamic";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="shp-admin">
      <noscript>
        <p className="ad-error">Enable JavaScript for sign-in and workspace edits.</p>
      </noscript>
      {children}
    </div>
  );
}
