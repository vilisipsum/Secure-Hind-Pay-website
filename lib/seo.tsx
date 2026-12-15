import { brand, origin, pages, contact } from "@/config/site";
import type { Metadata } from "next";
import { getSeo, type Article } from "./content";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
export const absolute = (path: string) => new URL(path, origin).href;
export function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\\u003c"),
      }}
    />
  );
}
export function organization(c: typeof contact) {
  const local = Boolean(c.address && c.phone);
  return {
    "@type": local ? ["Organization", "LocalBusiness"] : "Organization",
    "@id": origin + "/#company",
    name: brand,
    url: origin,
    ...(c.phone && { telephone: "+91" + c.phone }),
    ...(c.email && { email: c.email }),
    ...(local && { address: c.address }),
  };
}
export async function pageMetadata(path: string, post?: Article | null): Promise<Metadata> {
  const entry = pages[path];
  if (!entry && !post) return { title: "Page not found | " + brand, robots: { index: false } };
  const overrides = await getSeo(path);
  const title = (overrides.title || post?.seo_title || post?.title || entry[0]) + " | " + brand;
  const description = overrides.description || post?.seo_description || post?.excerpt || entry?.[1];
  const image = absolute(
    overrides.image_url || post?.image_url || "/social?path=" + encodeURIComponent(path),
  );
  return {
    title,
    description,
    alternates: { canonical: absolute(path) },
    openGraph: {
      type: post ? "article" : "website",
      siteName: brand,
      title,
      description,
      locale: "en_IN",
      url: absolute(path),
      images: [{ url: image, alt: title }],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}
export function Breadcrumbs({ path, name }: { path: string; name: string }) {
  const parent = path.startsWith("/blog/")
    ? ["Blog", "/blog"]
    : path.startsWith("/solar-solutions/")
      ? ["Solar solutions", "/solar-solutions"]
      : null;
  const parts = [["Home", "/"], ...(parent ? [parent] : []), [name, path]];
  return (
    <nav className="crumbs" aria-label="Breadcrumb">
      {parts.map(([text, url], i) =>
        i === parts.length - 1 ? (
          <span key={url} aria-current="page">
            {text}
          </span>
        ) : (
          <Link key={url} href={url}>
            {text}
            <ChevronRight aria-hidden size={14} />
          </Link>
        ),
      )}
      <JsonLd
        data={{
          "@type": "BreadcrumbList",
          itemListElement: parts.map(([name, url], i) => ({
            "@type": "ListItem",
            position: i + 1,
            name,
            item: absolute(url),
          })),
        }}
      />
    </nav>
  );
}
