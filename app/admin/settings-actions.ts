"use server";

import { z } from "zod";
import { assumptionsSchema } from "@/config/calculator";
import { pagePaths } from "@/config/site";
import { AdminError } from "@/lib/admin/access";
import { checkWrite, save } from "@/lib/admin/save";

const text = (length: number) => z.string().trim().max(length);
const path = text(250).refine((value) => pagePaths.includes(value), "Choose an active page.");
const version = z.iso.datetime({ offset: true }).or(z.literal(""));
const verified = z.literal("on", { error: "Please confirm these details are accurate." });
const phone = text(10)
  .regex(/^\d{10}$/, "Enter ten digits without the country code.")
  .or(z.literal(""));
const email = z.email().max(254).or(z.literal(""));
const contactFields = z.object({
  phone,
  whatsapp: phone,
  email,
  address: text(500),
  gst: text(80),
  privacyEmail: email,
  retention: text(500),
  reviewUrl: z
    .url({
      protocol: /^https$/,
      hostname: /(^|\.)(google\.com|google\.co\.in|g\.page|maps\.app\.goo\.gl)$/,
      error: "Enter a Google review link beginning with https.",
    })
    .or(z.literal("")),
});
const blocks = z.record(z.string(), z.object({ title: text(160), body: text(5000) }));

export async function saveSetting(form: FormData) {
  return save(async (db) => {
    const input = Object.fromEntries(form);
    const { key, version: previous } = z
      .object({
        key: z.enum(["contact", "subsidy", "calculator", "blocks"]),
        version,
        verified,
      })
      .parse(input);
    let value: object;
    if (key === "contact") value = contactFields.parse(input);
    else if (key === "subsidy") value = z.object({ text: text(1500).min(1) }).parse(input);
    else if (key === "calculator") {
      value = assumptionsSchema.parse({
        generationPerKw: Number(input.generationPerKw),
        areaPerKw: Number(input.areaPerKw),
        costMinPerKw: input.costMinPerKw === "" ? null : Number(input.costMinPerKw),
        costMaxPerKw: input.costMaxPerKw === "" ? null : Number(input.costMaxPerKw),
      });
    } else {
      const block = z.object({ path, title: text(160), body: text(5000) }).parse(input);
      if (Boolean(block.title) !== Boolean(block.body))
        throw new AdminError("Complete both fields or clear both to remove this section.");
      const { data, error } = await db.from("site_settings").select("value").eq("key", key).maybeSingle();
      if (error) throw new AdminError("Could not read the current page content.");
      const next = blocks.parse(data?.value ?? {});
      if (block.title) next[block.path] = { title: block.title, body: block.body };
      else delete next[block.path];
      value = next;
    }
    const query = previous
      ? db.from("site_settings").update({ value }).eq("key", key).eq("updated_at", previous)
      : db.from("site_settings").insert({ key, value });
    checkWrite(await query.select("key").maybeSingle());
  }, true);
}

export async function saveSeo(form: FormData) {
  return save(async (db) => {
    const {
      path: url,
      title,
      description,
      version: previous,
    } = z
      .object({
        path,
        version,
        title: text(150).min(1),
        description: text(350).min(1),
        verified,
      })
      .parse(Object.fromEntries(form));
    const query = previous
      ? db.from("seo_meta").update({ title, description }).eq("path", url).eq("updated_at", previous)
      : db.from("seo_meta").insert({ path: url, title, description });
    checkWrite(await query.select("path").maybeSingle());
  }, true);
}
