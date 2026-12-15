import { useSyncExternalStore } from "react";
import { z } from "zod";
import { propertyTypes } from "@/config/calculator";
import { quoteSchema } from "@/lib/leads/schema";
import { readSession, saveSession } from "./session";

const key = "shp:consultation:v1";
const draftSchema = z.object({
  step: z.number().int().min(0).max(3).default(0),
  propertyType: z.enum([...propertyTypes, ""]).default(""),
  monthlyBill: z.string().default(""),
  consumption: z.string().default(""),
  name: z.string().default(""),
  mobile: z.string().default(""),
  whatsapp: z.string().default(""),
  sameNumber: z.boolean().default(true),
  email: z.string().default(""),
  city: z.string().default(""),
  pin: z.string().default(""),
  solution: z.string().default(""),
  servicePage: z.string().default(""),
  preferredTime: z.string().default(""),
  message: z.string().default(""),
  quote: quoteSchema.optional(),
});

export type Draft = z.infer<typeof draftSchema>;
const blank = draftSchema.parse({});

function decode(raw: string | null) {
  if (!raw) return blank;
  try {
    return draftSchema.parse(JSON.parse(raw));
  } catch {
    return blank;
  }
}

function subscribe(listener: () => void) {
  window.addEventListener(key, listener);
  return () => window.removeEventListener(key, listener);
}

function write(draft: Draft | null) {
  saveSession(key, draft && JSON.stringify(draft));
  window.dispatchEvent(new Event(key));
}

export function useDraft() {
  const raw = useSyncExternalStore(
    subscribe,
    () => readSession(key),
    () => null,
  );
  const data = decode(raw);
  return {
    data,
    update(changes: Partial<Draft>) {
      write({ ...data, ...changes });
    },
    clear() {
      write(null);
    },
  };
}

// Retain existing contact details. Review the calculated fields before continuing.
export function attachQuote(propertyType: Draft["propertyType"], quote: NonNullable<Draft["quote"]>) {
  write({
    ...decode(readSession(key)),
    step: 1,
    propertyType,
    quote,
    monthlyBill: String(quote.monthlyBill),
    consumption: String(quote.consumption),
  });
}
