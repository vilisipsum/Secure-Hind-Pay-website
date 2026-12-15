import "server-only";
import { cache } from "react";
import { contact, subsidy } from "@/config/site";
import { defaultAssumptions, assumptionsSchema } from "@/config/calculator";
import { createPublicClient } from "@/lib/supabase/server";
import { z } from "zod";

export type Project = {
  id: string;
  title: string;
  description: string;
  category: string;
  image_url: string;
  alt: string;
  location?: string;
  capacity_kw?: number;
};
export type Testimonial = { id: string; name: string; quote: string; location?: string };
export type Article = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  image_url: string;
  alt: string;
  author: string;
  published_at: string;
  updated_at: string;
  seo_title: string;
  seo_description: string;
};
type Seo = { title?: string; description?: string; image_url?: string };
const blocks = z.record(z.string(), z.object({ title: z.string(), body: z.string() }));
// A failed refresh must not replace a previously published page with empty
// content or an article 404. Defaults only apply to absent configuration.
function requireRead(resource: string, error?: { code: string } | null) {
  if (error) throw new Error("Cannot load " + resource + " (" + error.code + ")");
}
export const getSettings = cache(async () => {
  const db = createPublicClient();
  const res = await db
    ?.from("site_settings")
    .select("key,value")
    .in("key", ["contact", "calculator", "subsidy", "blocks"]);
  requireRead("site settings", res?.error);
  const values = Object.fromEntries((res?.data ?? []).map((row) => [row.key, row.value]));
  const info = { ...contact };
  for (const key of Object.keys(info) as (keyof typeof info)[]) {
    const value = values.contact?.[key];
    if (typeof value === "string") info[key] = value.trim();
  }
  return {
    calculator:
      values.calculator === undefined ? defaultAssumptions : assumptionsSchema.parse(values.calculator),
    contact: info,
    subsidy: z.object({ text: z.string().trim().min(1) }).safeParse(values.subsidy).data ?? subsidy,
    blocks: blocks.safeParse(values.blocks).data ?? {},
  };
});
export const getSeo = cache(async (path: string): Promise<Seo> => {
  const result = await createPublicClient()
    ?.from("seo_meta")
    .select("title,description,image_url")
    .eq("path", path)
    .maybeSingle();
  requireRead("metadata", result?.error);
  return result?.data ?? {};
});
async function published<T>(table: string, columns = "*"): Promise<T[]> {
  const res = await createPublicClient()
    ?.from(table)
    .select(columns)
    .eq("published", true)
    .order(table === "posts" ? "published_at" : "created_at", { ascending: false });
  requireRead(table, res?.error);
  return (res?.data ?? []) as unknown as T[];
}
export const getProjects = cache(() => published<Project>("projects"));
export const getReviews = cache(() => published<Testimonial>("testimonials"));
export const getPosts = cache(() =>
  published<Omit<Article, "content">>(
    "posts",
    "id,slug,title,excerpt,image_url,alt,author,published_at,updated_at,seo_title,seo_description",
  ),
);
export const getArticle = cache(async (slug: string): Promise<Article | null> => {
  const res = await createPublicClient()
    ?.from("posts")
    .select("*")
    .eq("slug", slug)
    .eq("published", true)
    .maybeSingle();
  requireRead("article", res?.error);
  return res?.data ?? null;
});
