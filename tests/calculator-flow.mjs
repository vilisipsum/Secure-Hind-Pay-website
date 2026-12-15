// Run alongside an unconfigured local "npm run dev". Never submit to a real deployment.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { readFile, readdir, unlink } from "node:fs/promises";
import path from "node:path";
import { parseEnv } from "node:util";
import { chromium } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";

const origin = "http://127.0.0.1:3000";
const edge = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const executablePath = process.env.CHROME_PATH || (existsSync(edge) ? edge : undefined);
const run = "QA " + randomUUID();
const marker = run.slice(3);
const intents = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  "SUPABASE_SECRET_KEY",
  "TURNSTILE_SECRET_KEY",
  "NEXT_PUBLIC_TURNSTILE_SITE_KEY",
  "RESEND_API_KEY",
  "WHATSAPP_TOKEN",
  "NEXT_PUBLIC_GA_ID",
];
function assertTestEnvironment(env) {
  for (const key of intents) assert.ok(!env[key], "Local UI tests require an unconfigured " + key + ".");
}
assertTestEnvironment(process.env);
for (const name of [".env", ".env.local", ".env.development", ".env.development.local"]) {
  if (existsSync(name)) assertTestEnvironment(parseEnv(await readFile(name, "utf8")));
}
assert.match(
  await readFile("lib/leads/submit.ts", "utf8"),
  /x-local-test/,
  "Missing local-only submission guard",
);

async function fixtureStore(table) {
  const folder = path.resolve(".local-data", table);
  const files = async () => (existsSync(folder) ? await readdir(folder) : []);
  const existing = new Set(await files());
  return async function check() {
    const matching = [];
    for (const name of await files()) {
      if (existing.has(name) || !/^[0-9a-f-]{36}\.json$/.test(name)) continue;
      const filename = path.join(folder, name);
      const row = JSON.parse(await readFile(filename, "utf8"));
      if (row.name !== run || row.id + ".json" !== name) continue;
      matching.push(row);
      // Only this test's new, uniquely tagged local fixture is removed.
      await unlink(filename);
    }
    return matching;
  };
}

const leads = await fixtureStore("leads");
const callbacks = await fixtureStore("callback_requests");
const browser = await chromium.launch({ executablePath, headless: true });
try {
  const context = await browser.newContext({
    baseURL: origin,
    viewport: { width: 360, height: 780 },
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("**/*", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin !== origin) return route.abort();
    if (request.method() !== "POST") return route.continue();
    if (!["/api/leads", "/api/callback"].includes(url.pathname)) return route.abort();
    return route.continue({ headers: { ...request.headers(), "x-local-test": "1" } });
  });
  page.setDefaultTimeout(20_000);
  async function checkLayout(selector) {
    const [width, viewport] = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
    assert.ok(width <= viewport, selector + " overflows by " + (width - viewport) + " px");
    const audit = await new AxeBuilder({ page })
      .include(selector)
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    assert.deepEqual(
      audit.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target) })),
      [],
    );
  }
  const step = (index) => page.locator("#consultation").getByText("Step " + index + " of 4");
  const fill = (id, text) => page.locator("#" + id).fill(text);
  const next = () => page.locator("#consultation").getByRole("button", { name: "Continue" }).click();
  async function send(id, endpoint) {
    const reply = page.waitForResponse(
      (res) => res.url() === origin + endpoint && res.request().method() === "POST",
    );
    await page.locator("#" + id + ' button[type="submit"]').click();
    const response = await reply;
    assert.equal(response.status(), 201);
    assert.deepEqual(await response.json(), { ok: true, local: true });
    await page
      .locator("#" + id)
      .getByText("Saved locally for testing")
      .waitFor();
  }

  await page.goto("/solar-savings-calculator?utm_source=qa&utm_medium=browser&utm_campaign=" + marker);
  await page.waitForFunction(() => sessionStorage.getItem("shp:source:v1") !== null);
  const calculate = page.getByRole("button", { name: "Calculate my savings" });
  await calculate.click();
  await page.locator('#calc-monthlyBill[aria-invalid="true"]').waitFor();
  await checkLayout('form[aria-label="Solar savings calculator"]');
  await fill("calc-monthlyBill", "2400");
  await fill("calc-consumption", "280");
  await fill("calc-areaSqFt", "200");
  await fill("calc-tariff", "8");
  await page.getByRole("button", { name: "sq m", exact: true }).click();
  assert.equal(Number(await page.locator("#calc-areaSqFt").inputValue()), 18.580608);
  await page.getByRole("button", { name: "sq ft", exact: true }).click();
  await calculate.click();
  await page.getByText("2 kW", { exact: true }).waitFor();
  await page.getByText("₹1,920", { exact: true }).waitFor();
  await page.getByRole("link", { name: /personalized solar quote/i }).click();
  await step(2).waitFor();
  assert.equal(await page.locator("#lead-monthlyBill").inputValue(), "2400");
  assert.equal(await page.locator("#lead-consumption").inputValue(), "280");
  await next();
  await step(3).waitFor();
  await fill("lead-name", run);
  await fill("lead-mobile", "12");
  await fill("lead-pin", "12345");
  await next();
  await page.locator('#lead-mobile[aria-invalid="true"]').waitFor();
  await page.locator('#lead-pin[aria-invalid="true"]').waitFor();
  await checkLayout("#consultation");
  await page.reload();
  await step(3).waitFor();
  assert.equal(await page.locator("#lead-name").inputValue(), run);
  await fill("lead-mobile", "9000000000");
  await fill("lead-email", marker + "@example.invalid");
  await fill("lead-city", "Test city");
  await fill("lead-pin", "110001");
  await next();
  await step(4).waitFor();
  await page.locator("#lead-preferredTime").selectOption("Evening");
  await page.locator('#consultation button[type="submit"]').click();
  await page.locator('#lead-consent[aria-invalid="true"]').waitFor();
  await page.locator("#lead-consent").check();
  await send("consultation", "/api/leads");
  assert.equal(await page.evaluate(() => sessionStorage.getItem("shp:consultation:v1")), null);
  const records = await leads();
  assert.equal(records.length, 1);
  const [record] = records;
  assert.equal(record.whatsapp, record.mobile);
  assert.equal(record.utm.utm_campaign, marker);
  assert.equal(record.source, "qa");
  assert.equal(record.quote.annualSavings, 23040);
  assert.equal(record.page_url, origin + "/contact");
  assert.ok(record.consent_at && record.consent_version);

  await page.setViewportSize({ width: 1280, height: 800 });
  await checkLayout("#callback");
  await fill("callback-name", run);
  await fill("callback-mobile", "9000000000");
  await page.locator("#callback-preferredTime").selectOption("Morning");
  await page.locator("#callback-consent").check();
  await send("callback", "/api/callback");
  const contacts = await callbacks();
  assert.equal(contacts.length, 1);
  assert.equal(contacts[0].preferred_time, "Morning");
  assert.equal(contacts[0].utm.utm_campaign, marker);
  await page.locator("[data-privacy-settings]").click();
  await page.getByRole("region", { name: "Cookie settings" }).getByRole("button", { name: "Close" }).click();
  assert.deepEqual(errors, []);
  console.log(
    "Calculator, 360 px layout, form validation, restored draft, local quote, callback, attribution, privacy controls and scoped axe checks passed.",
  );
} finally {
  await browser.close();
  await leads();
  await callbacks();
}
