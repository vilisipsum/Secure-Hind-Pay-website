"use server";

import sharp from "sharp";
import { z } from "zod";
import { AdminError, type Database } from "@/lib/admin/access";
import { sanitizeArticle } from "@/lib/admin/article";
import { adminURL, publications, type Publication } from "@/lib/admin/model";
import { checkWrite, save } from "@/lib/admin/save";

const optional = (max: number) => z.string().trim().max(max);
const required = (max: number) => optional(max).min(1, "This field is required.");
const version = z.iso.datetime({ offset: true });
const identity = z.object({ table: publications, id: z.uuid(), version });
const publication = z.object({
  table: publications,
  id: z.uuid().or(z.literal("")),
  version: version.or(z.literal("")),
  published: z.literal("on").optional(),
  verified: z.literal("on").optional(),
});
const post = z.object({
  title: required(160),
  slug: required(160).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lower-case letters, numbers and hyphens."),
  excerpt: optional(600),
  author: optional(120),
  content: optional(150000).transform(sanitizeArticle),
  seo_title: optional(150),
  seo_description: optional(320),
  alt: optional(300),
});
const project = z.object({
  title: required(160),
  category: required(80),
  description: optional(1500),
  location: optional(150).transform((value) => value || null),
  capacity_kw: z.union([z.literal("").transform(() => null), z.coerce.number().positive().max(10000000)]),
  alt: optional(300),
});
const testimonial = z.object({
  name: required(120),
  quote: required(1800),
  location: optional(150).transform((value) => value || null),
});

async function upload(db: Database, table: Publication, file: File) {
  if (
    file.size > 4 * 1024 * 1024 ||
    !["image/jpeg", "image/png", "image/webp", "image/avif"].includes(file.type)
  ) {
    throw new AdminError("Use a JPEG, PNG, WebP or AVIF image up to 4 MiB.");
  }
  let image: Buffer;
  try {
    const source = sharp(await file.arrayBuffer(), { limitInputPixels: 32_000_000, failOn: "error" });
    const metadata = await source.metadata();
    if (!["jpeg", "png", "webp", "heif"].includes(metadata.format) || (metadata.pages ?? 1) > 1) {
      throw new Error("Not a supported image");
    }
    image = await source
      .rotate()
      .resize({ width: 1920, height: 1920, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 84 })
      .toBuffer();
  } catch {
    throw new AdminError("Use a single, valid image under 32 megapixels.");
  }
  const bucket = db.storage.from("media");
  const name = table + "/" + crypto.randomUUID() + ".webp";
  const { error } = await bucket.upload(name, image, {
    contentType: "image/webp",
    cacheControl: "31536000",
    upsert: false,
  });
  if (error) throw new AdminError("Image upload failed. Check access to the Supabase media bucket.");
  return bucket.getPublicUrl(name).data.publicUrl;
}

function requireReviewed(data: object) {
  if (
    Object.values(data).some(
      (value) => typeof value === "string" && /\[EDIT\b|\bDRAFT\b|needs expert review/i.test(value),
    )
  ) {
    throw new AdminError(
      "Remove draft labels and complete all placeholders after expert review before publishing.",
    );
  }
}

export async function savePublication(form: FormData) {
  return save(async (db) => {
    const fields = Object.fromEntries(form);
    const { id, table, published: publish, verified, version: previous } = publication.parse(fields);
    const published = Boolean(publish);
    if (published && !verified)
      throw new AdminError("Confirm the facts and publishing rights before going live.");
    let data: Record<string, unknown>;
    if (table === "testimonials") {
      data = { ...testimonial.parse(fields), published };
    } else {
      const { data: current, error } = id
        ? await db
            .from(table)
            .select(table === "posts" ? "published_at,image_url" : "image_url")
            .eq("id", id)
            .eq("updated_at", previous)
            .maybeSingle<{ published_at?: string; image_url: string }>()
        : { data: null, error: null };
      if (id && (!current || error)) throw new AdminError("This record has changed. Reload before saving.");
      if (table === "posts") {
        const article = post.parse(fields);
        if (
          published &&
          (!article.author ||
            !article.excerpt ||
            !article.seo_title ||
            !article.seo_description ||
            !article.content.replace(/<[^>]+>/g, "").trim())
        ) {
          throw new AdminError(
            "An article needs a byline, summary, body and both SEO fields before publication.",
          );
        }
        data = {
          ...article,
          published,
          published_at: current?.published_at || (published ? new Date().toISOString() : null),
        };
      } else {
        const item = project.parse(fields);
        if ((item.location || item.capacity_kw) && !verified) {
          throw new AdminError("Verify the project location and capacity, or leave them blank.");
        }
        data = { ...item, published };
      }
      if (published) requireReviewed(data);
      const file = form.get("image");
      const newImage = file instanceof File && file.size ? file : null;
      if (published && (!data.alt || (!newImage && !current?.image_url))) {
        throw new AdminError("Provide an image and a description of the image before publishing.");
      }
      data.image_url = newImage ? await upload(db, table, newImage) : current?.image_url || "";
    }
    if (published && table === "testimonials") requireReviewed(data);
    const query = id
      ? db.from(table).update(data).eq("id", id).eq("updated_at", previous)
      : db.from(table).insert(data);
    checkWrite(await query.select("id").maybeSingle());
    return adminURL(table, { saved: published ? "published" : "draft" });
  }, true);
}

export async function removeDraft(form: FormData) {
  return save(async (db) => {
    const { id, table, version } = identity
      .extend({ confirmation: z.literal("on") })
      .parse(Object.fromEntries(form));
    checkWrite(
      await db
        .from(table)
        .delete()
        .eq("id", id)
        .eq("updated_at", version)
        .eq("published", false)
        .select("id")
        .maybeSingle(),
    );
    return adminURL(table, { saved: "removed" });
  }, true);
}
