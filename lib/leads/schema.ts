import { z } from "zod";
import { calculatorSchema, propertyTypes } from "../../config/calculator";
import { offered } from "../../config/services.config";

export const CONSENT_VERSION = "consultation-v1";
export const CONSENT_TEXT =
  "I agree to Secure Hind Pay using my details to respond to this request by phone, WhatsApp or email, as described in the Privacy Policy.";

function isSingleLine(value: string) {
  return Array.from(value).every((ch) => ch.charCodeAt(0) >= 32 && ch.charCodeAt(0) !== 127);
}

function line(label: string, max = 80) {
  return z
    .string()
    .trim()
    .min(1, `Enter ${label}.`)
    .max(max, `Use up to ${max} characters.`)
    .refine(isSingleLine, "Use a single line of text.");
}

const mobile = z
  .string()
  .trim()
  .regex(/^[6-9]\d{9}$/, "Enter a 10-digit Indian mobile number.");
const name = line("your name", 100).min(2, "Enter your name.");
const consent = z.literal(true, { error: "Please agree to the privacy notice to continue." });
export const preferredTimes = ["Morning", "Afternoon", "Evening", "Any time"] as const;
const preferredTime = z.enum(preferredTimes, { error: "Choose a preferred time." });
const { monthlyBill, consumption } = calculatorSchema.shape;

export const propertySchema = z.object({
  propertyType: z.enum(propertyTypes, { error: "Choose a property type." }),
});
export const electricitySchema = z.object({ monthlyBill, consumption: consumption.optional() });
export const contactSchema = z.object({
  name,
  mobile,
  whatsapp: mobile,
  email: z
    .string()
    .trim()
    .max(254)
    .pipe(z.email({ error: "Enter a valid email address." })),
  city: line("your city", 100),
  pin: z
    .string()
    .trim()
    .regex(/^[1-9]\d{5}$/, "Enter a valid 6-digit PIN code."),
});
export const requirementsSchema = z.object({
  solution: line("a solution").refine(
    (value) => value === "unsure" || offered.some((service) => service.value === value),
    "Choose a listed solar solution.",
  ),
  preferredTime,
  message: z
    .string()
    .trim()
    .max(1500, "Use up to 1,500 characters.")
    .refine((s) => !s.includes("\0"))
    .optional(),
  consent,
});

// A snapshot of user inputs and estimates for context, never a price commitment.
const estimate = z.number().nonnegative().max(Number.MAX_SAFE_INTEGER);
export const quoteSchema = z.object({
  ...calculatorSchema.shape,
  recommendedKw: estimate,
  generationKwh: estimate,
  monthlySavings: estimate,
  annualSavings: estimate,
  costMin: estimate.nullable(),
  costMax: estimate.nullable(),
  paybackMin: estimate.nullable(),
  paybackMax: estimate.nullable(),
});

const attributionValue = z.string().trim().max(180).refine(isSingleLine).optional();
const requestFields = {
  website: z.string().max(0).optional(),
  turnstileToken: z.string().max(2048).optional(),
  source: attributionValue,
  pageUrl: z
    .string()
    .max(2048)
    .pipe(z.url({ protocol: /^https?$/ }))
    .optional(),
  utm: z
    .object({
      utm_source: attributionValue,
      utm_medium: attributionValue,
      utm_campaign: attributionValue,
      utm_term: attributionValue,
      utm_content: attributionValue,
      utm_id: attributionValue,
    })
    .optional(),
};
export const callbackSchema = z.object({ name, mobile, preferredTime, consent, ...requestFields });
export const leadSchema = z.object({
  ...propertySchema.shape,
  ...electricitySchema.shape,
  ...contactSchema.shape,
  ...requirementsSchema.shape,
  quote: quoteSchema.optional(),
  ...requestFields,
});

export type LeadInput = z.infer<typeof leadSchema>;
export type CallbackInput = z.infer<typeof callbackSchema>;
