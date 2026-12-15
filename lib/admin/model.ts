import { z } from "zod";

export const statuses = ["New", "Contacted", "Qualified", "Proposal Sent", "Converted", "Lost"] as const;
export const inboxSchema = z.enum(["leads", "callback_requests"]);
export type Inbox = z.infer<typeof inboxSchema>;
export const publications = z.enum(["posts", "projects", "testimonials"]);
export type Publication = z.infer<typeof publications>;
export const roles = z.enum(["admin", "editor", "sales"]);
export type Role = z.infer<typeof roles>;
export type Feedback = {
  error?: string;
  message?: string;
  destination?: string;
  factor?: { id: string; qr: string; secret: string };
};
export type AdminAction = (form: FormData) => Promise<Feedback>;
export type Params = Record<string, string | string[] | undefined>;
export function param(params: Params, name: string) {
  const value = params[name];
  return typeof value === "string" ? value : "";
}
export function pageNumber(params: Params) {
  return z.coerce.number().int().min(1).max(100000).catch(1).parse(param(params, "page"));
}
export function adminURL(tab: string, options: Record<string, string> = {}) {
  const query = new URLSearchParams({ tab });
  for (const [key, value] of Object.entries(options)) if (value) query.set(key, value);
  return "/admin?" + query.toString();
}
export function formatTime(timestamp: string) {
  return new Date(timestamp).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export const filterSchema = z.object({
  // Restrict search syntax before passing it to PostgREST's or() expression.
  q: z
    .string()
    .trim()
    .max(80)
    .regex(/^[\p{L}\p{M}\p{N} @.+-]*$/u, "Use letters, numbers, spaces, @, dots, plus or hyphens."),
  status: z.enum(statuses).or(z.literal("")),
});

export type Filters = z.infer<typeof filterSchema>;
