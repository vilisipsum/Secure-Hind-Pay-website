import assert from "node:assert/strict";
import test from "node:test";
import { calculateSolar, defaultAssumptions } from "../config/calculator";
import { services } from "../config/services.config";
import { callbackSchema, CONSENT_TEXT, CONSENT_VERSION, leadSchema } from "../lib/leads/schema";
import { intakeRecord } from "../lib/leads/record";
import {
  BodyTooLarge,
  clientIP,
  isLoopback,
  localLimiter,
  rateKey,
  readSubmission,
  verifyChallenge,
} from "../lib/leads/security";

const origin = "https://example.invalid";
const callback = {
  name: "Test User",
  mobile: "9000000000",
  preferredTime: "Any time",
  consent: true,
  website: "",
  utm: { utm_source: "qa", unexpected: "ignored" },
  pageUrl: origin + "/contact?private=ignored#ignore",
};
const lead = {
  ...callback,
  city: "Sample",
  pin: "100000",
  propertyType: "Home",
  monthlyBill: 1200,
  consumption: 150,
  email: "test@example.invalid",
  whatsapp: callback.mobile,
  solution: "unsure",
};

test("both endpoints require consent, a valid mobile, an empty trap and a listed time", () => {
  for (const [schema, form] of [
    [callbackSchema, callback],
    [leadSchema, lead],
  ] as const) {
    assert.equal(schema.safeParse(form).success, true);
    for (const invalid of [
      { consent: false },
      { consent: "true" },
      { mobile: "1234567890" },
      { mobile: "+919000000000" },
      { mobile: "900000000" },
      { website: "bot" },
      { name: "\n" },
      { preferredTime: "midnight" },
      { turnstileToken: "a".repeat(2049) },
      { pageUrl: "javascript:alert(1)" },
    ]) {
      assert.equal(schema.safeParse({ ...form, ...invalid }).success, false);
    }
  }
});

test("lead validation rejects malformed PIN, invalid power inputs and disabled services", () => {
  for (const invalid of [
    { pin: "010000" },
    { pin: "10000" },
    { pin: "1e0000" },
    { monthlyBill: Infinity },
    { monthlyBill: 0 },
    { consumption: -1 },
    { email: "test" },
    { whatsapp: "0123456789" },
    { solution: "not-listed" },
    { message: "test\0" },
  ])
    assert.equal(leadSchema.safeParse({ ...lead, ...invalid }).success, false);
  for (const service of services) {
    assert.equal(leadSchema.safeParse({ ...lead, solution: service.value }).success, service.enabled);
  }
});

test("server owns consent evidence and ignores hidden metadata, credentials and forged amounts", () => {
  const quote = calculateSolar({ ...lead, tariff: 8, areaSqFt: 500 });
  const data = leadSchema.parse({
    ...lead,
    quote: { ...quote, annualSavings: 99999999, costMin: 100 },
    status: "Converted",
    turnstileToken: "secret",
    consent_version: "fake",
    consent_text: "fake",
    consent_at: "fake",
    id: "fake",
  });
  const record = intakeRecord(data, origin, defaultAssumptions);
  assert.ok("quote" in record);
  assert.deepEqual(record.quote, quote);
  assert.equal(record.page_url, origin + "/contact");
  assert.deepEqual(record.utm, { utm_source: "qa" });
  assert.equal(record.source, "qa");
  assert.equal(record.consent_text, CONSENT_TEXT);
  assert.equal(record.consent_version, CONSENT_VERSION);
  assert.ok(Date.parse(record.consent_at));
  for (const key of ["turnstileToken", "website", "status", "consent"]) assert.ok(!(key in record));
  const stale = intakeRecord({ ...data, consumption: 151 }, origin, defaultAssumptions);
  assert.ok("quote" in stale && stale.quote === null);
  const otherSite = intakeRecord(
    callbackSchema.parse({ ...callback, pageUrl: "https://wrong.invalid/q" }),
    origin,
    defaultAssumptions,
  );
  assert.equal(otherSite.page_url, origin + "/");
  assert.ok(!("quote" in otherSite));
});

test("trusted IP extraction fails closed and ignores unrelated forwarding headers", () => {
  const h = new Headers({ "x-forwarded-for": "192.0.2.3", "x-real-ip": "2001:db8::0010" });
  assert.equal(clientIP(h, undefined), null);
  assert.equal(clientIP(h, "x-vercel-forwarded-for"), null);
  assert.equal(clientIP(h, "x-real-ip"), "2001:db8::10");
  h.set("x-real-ip", "192.0.2.5, 192.0.2.6");
  assert.equal(clientIP(h, "x-real-ip"), null);
  assert.match(rateKey("192.0.2.3", "secret"), /^[a-f0-9]{64}$/);
  assert.notEqual(rateKey("192.0.2.3", "secret"), rateKey("192.0.2.3", "rotated"));
  assert.ok(isLoopback("localhost:3000") && isLoopback("127.0.0.1") && isLoopback("[::1]:3000"));
  assert.ok(!isLoopback("localhost.example.invalid"));
});

test("development rate limit resets after 15 minutes", () => {
  const allow = localLimiter();
  for (let i = 0; i < 5; i++) assert.equal(allow("ip", i), true);
  assert.equal(allow("ip", 899999), false);
  assert.equal(allow("other", 899999), true);
  assert.equal(allow("ip", 900000), true);
});

test("Turnstile requires an affirmative response on the expected hostname", async () => {
  const target = "example.invalid";
  function mock(success: boolean, hostname: string): typeof fetch {
    return async (url, init) => {
      assert.equal(url, "https://challenges.cloudflare.com/turnstile/v0/siteverify");
      assert.equal(init?.method, "POST");
      assert.ok(init?.body instanceof URLSearchParams);
      assert.equal(init.body.get("response"), "token");
      assert.equal(init.body.get("secret"), "secret");
      return Response.json({ success, hostname });
    };
  }
  assert.equal(await verifyChallenge("token", "secret", target, mock(true, target)), true);
  assert.equal(await verifyChallenge("token", "secret", target, mock(false, target)), false);
  assert.equal(await verifyChallenge("token", "secret", target, mock(true, "other.invalid")), false);
  assert.equal(await verifyChallenge("", "secret", target, mock(true, target)), false);
  await assert.rejects(
    verifyChallenge("token", "secret", target, async () => new Response(null, { status: 503 })),
  );
});

test("submission size is enforced on bytes independently of Content-Length", async () => {
  const request = (body: string, headers?: HeadersInit) =>
    new Request(origin, { method: "POST", body, headers });
  assert.deepEqual(await readSubmission(request('{"consent":true}')), { consent: true });
  await assert.rejects(readSubmission(request("{}", { "Content-Length": "999999" })), BodyTooLarge);
  await assert.rejects(readSubmission(request("₹".repeat(9000))), BodyTooLarge);
  await assert.rejects(readSubmission(request("bad")), SyntaxError);
});
