import "server-only";
import { Resend } from "resend";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { LeadInput, CallbackInput } from "./schema";

type Delivery = { state: "accepted"; provider_id: string } | { state: "failed" | "unconfigured" };

async function sendMail(
  to: string | undefined,
  subject: string,
  text: string,
  idempotencyKey: string,
): Promise<Delivery> {
  const { RESEND_API_KEY: key, RESEND_FROM: from } = process.env;
  if (!key || !from || !to) return { state: "unconfigured" };
  const resend = new Resend(key);
  const result = await resend.emails.send(
    { from, to, subject, text },
    { idempotencyKey, signal: AbortSignal.timeout(7000) },
  );
  return result.data?.id ? { state: "accepted", provider_id: result.data.id } : { state: "failed" };
}

async function sendWhatsApp(mobile: string): Promise<Delivery> {
  const {
    WHATSAPP_PHONE_ID: phoneId,
    WHATSAPP_TOKEN: token,
    WHATSAPP_API_VERSION: version,
    WHATSAPP_TEMPLATE: name,
    WHATSAPP_LANGUAGE: code,
  } = process.env;
  if (!token || !name || !code || !phoneId?.match(/^\d+$/) || !version?.match(/^v\d+\.\d+$/)) {
    return { state: "unconfigured" };
  }
  const response = await fetch("https://graph.facebook.com/" + version + "/" + phoneId + "/messages", {
    method: "POST",
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to: "91" + mobile,
      type: "template",
      template: { name, language: { code } },
    }),
    signal: AbortSignal.timeout(7000),
    cache: "no-store",
  });
  const id = response.ok && (await response.json()).messages?.[0]?.id;
  return id ? { state: "accepted", provider_id: id } : { state: "failed" };
}

// Run only after durable insertion. Never expose API errors or client data in
// logs, or encourage a duplicate submission when a notification is delayed.
export async function notify(
  db: SupabaseClient,
  id: string,
  data: CallbackInput | LeadInput,
  origin: string,
) {
  const isLead = "email" in data;
  const reference = isLead ? { lead_id: id } : { callback_id: id };
  const subject = isLead ? "New solar consultation" : "New callback request";
  const businessText = [
    "A request is ready for review in the Secure Hind Pay dashboard.",
    "Reference " + id,
    origin + "/admin",
  ].join("\n\n");
  const delivery = async (channel: string, send: () => Promise<Delivery>) => {
    const result = await send().catch(() => ({ state: "failed" as const }));
    if (result.state !== "accepted") console.error("Notification", channel, result.state, id);
    const { error } = await db.from("delivery_log").insert({ ...reference, channel, ...result });
    if (error) console.error("Could not log notification outcome", id, error.code);
  };
  const jobs = [
    delivery("business", () =>
      sendMail(process.env.LEAD_NOTIFICATION_EMAIL, subject, businessText, id + "-business"),
    ),
  ];
  if (isLead) {
    const text = [
      "Thank you for contacting Secure Hind Pay.",
      "We received your request for a rooftop solar consultation. We’ll use your preferred time when arranging a call.",
      "If you did not request a consultation, or would like to withdraw your consent, see " +
        origin +
        "/privacy-policy.",
    ].join("\n\n");
    jobs.push(
      delivery("customer", () =>
        sendMail(data.email, "Your Secure Hind Pay consultation request", text, id + "-customer"),
      ),
    );
    if (process.env.WHATSAPP_CONFIRMATION_ENABLED === "true") {
      jobs.push(delivery("whatsapp", () => sendWhatsApp(data.whatsapp)));
    }
  }
  await Promise.all(jobs);
}
