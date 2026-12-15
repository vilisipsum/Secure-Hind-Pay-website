import type { MetadataRoute } from "next";
import { pagePaths, origin } from "@/config/site";
import { getPosts } from "@/lib/content";
export const revalidate = 300;
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = await getPosts();
  return [
    ...pagePaths.map((path) => ({ url: origin + path })),
    ...posts.map((p) => ({ url: origin + "/blog/" + p.slug, lastModified: p.updated_at })),
  ];
}
