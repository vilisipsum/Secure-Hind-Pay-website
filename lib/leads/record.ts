import { calculateSolar, type CalculatorAssumptions } from "../../config/calculator";
import { CONSENT_TEXT, CONSENT_VERSION, type CallbackInput, type LeadInput } from "./schema";

export function intakeRecord(
  data: LeadInput | CallbackInput,
  origin: string,
  calculator: CalculatorAssumptions,
) {
  // Never store arbitrary URL queries, credentials, fragments or unrelated hosts.
  const page = new URL(data.pageUrl || "/", origin);
  const shared = {
    id: crypto.randomUUID(),
    name: data.name,
    mobile: data.mobile,
    preferred_time: data.preferredTime,
    source: data.source || data.utm?.utm_source || "direct",
    page_url: page.origin === origin ? origin + page.pathname : origin + "/",
    utm: data.utm ?? {},
    consent_text: CONSENT_TEXT,
    consent_version: CONSENT_VERSION,
    consent_at: new Date().toISOString(),
  };
  if (!("propertyType" in data)) return shared;
  // The submitted snapshot is untrusted. Recompute all amounts server-side
  // and discard stale estimates when the bill or units have since changed.
  const quote =
    data.quote && data.quote.monthlyBill === data.monthlyBill && data.quote.consumption === data.consumption
      ? calculateSolar(data.quote, calculator)
      : null;
  return {
    ...shared,
    property_type: data.propertyType,
    monthly_bill: data.monthlyBill,
    consumption: data.consumption ?? null,
    whatsapp: data.whatsapp,
    email: data.email,
    city: data.city,
    pin: data.pin,
    solution: data.solution,
    message: data.message || "",
    quote,
  };
}
