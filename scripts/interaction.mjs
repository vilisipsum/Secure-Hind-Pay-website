// Short mobile interaction sample. For real-user INP, check field data after launch.
import { chromium } from "playwright";
import { existsSync } from "node:fs";
import { strict as assert } from "node:assert";

const edge = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || (existsSync(edge) ? edge : undefined),
  args: ["--disable-webgl"],
});
const baseURL = "http://127.0.0.1:" + (Number(process.env.PORT) || 3000);
const options = { baseURL, viewport: { width: 360, height: 800 }, hasTouch: true, isMobile: true };
try {
  const context = await browser.newContext(options);
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const client = await context.newCDPSession(page);
  await client.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await page.addInitScript(() => {
    window.samples = [];
    window.busy = [];
    if (PerformanceObserver.supportedEntryTypes.includes("long-animation-frame")) {
      new PerformanceObserver((list) => {
        for (const f of list.getEntries()) {
          if (f.duration < 80) continue;
          window.busy.push({
            at: Math.round(f.startTime),
            ms: Math.round(f.duration),
            scripts: f.scripts.map((s) => [
              s.sourceFunctionName,
              s.sourceURL.split("/").pop(),
              Math.round(s.duration),
            ]),
          });
        }
      }).observe({ type: "long-animation-frame", buffered: true });
    }
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) {
        if (e.interactionId)
          window.samples.push({
            id: e.interactionId,
            at: Math.round(e.startTime),
            ms: e.duration,
            event: e.name,
            control:
              e.target?.closest?.("button,a,summary")?.getAttribute("aria-label") ||
              e.target?.closest?.("button,a,summary")?.textContent?.slice(0, 40),
            delay: Math.round(e.processingStart - e.startTime),
            handler: Math.round(e.processingEnd - e.processingStart),
          });
      }
    }).observe({ type: "event", durationThreshold: 16, buffered: true });
  });
  await page.goto("/", { waitUntil: "networkidle" });
  await page.locator(".art picture img").evaluate((img) => img.decode());
  await page.getByRole("button", { name: "Open menu" }).tap();
  await page.getByRole("button", { name: "Close menu" }).tap();
  await page.getByRole("button", { name: "Day", exact: true }).tap();
  await page.locator(".alt-art").evaluate((img) => img.decode());
  assert.equal(await page.evaluate(() => scrollY), 0, "Day control moved the hero out of view");
  assert.match(await page.locator(".alt-art").evaluate((img) => img.currentSrc), /day-mobile\.avif$/);
  await page.getByRole("button", { name: "Sunset", exact: true }).tap();
  await page.locator(".spot-0 button").tap();
  await page.locator(".spot-info").waitFor();
  await page.locator(".spot-0 button").tap();
  await page.locator("#calculator").scrollIntoViewIfNeeded();
  const calculate = page.getByRole("button", { name: "Calculate my savings" });
  await calculate.tap();
  await page.locator('#calc-monthlyBill[aria-invalid="true"]').waitFor();
  await page.locator("#roof").scrollIntoViewIfNeeded();
  await page.locator(".viewer img").evaluate((img) => img.decode());
  const pictures = await page.locator("#roof img").evaluateAll((imgs) => imgs.map((img) => img.currentSrc));
  assert.equal(pictures.length, 3);
  for (const url of pictures) assert.match(url, /-mobile\.avif$/);
  await page.waitForTimeout(1500);
  assert.equal(await page.locator("canvas").count(), 0);
  await page.locator(".faq summary").first().tap();
  await page.locator(".faq details[open]").waitFor();
  await page.waitForTimeout(500);
  assert.deepEqual(errors, []);
  const timings = await page.evaluate(() => window.samples);
  const max = Math.max(0, ...timings.map((row) => row.ms));
  console.table(timings.filter((row) => row.ms >= 100));
  if (max >= 200) console.log(JSON.stringify(await page.evaluate(() => window.busy.slice(-12))));
  console.log("Mobile fallback, menu, lighting, hotspot, invalid calculation and FAQ passed.", {
    observedInteractions: new Set(timings.map((row) => row.id)).size,
    slowestEventMs: max,
  });
  const noScript = await browser.newContext({ ...options, javaScriptEnabled: false });
  const staticPage = await noScript.newPage();
  await staticPage.goto("/", { waitUntil: "load" });
  await staticPage.locator("h1").waitFor();
  await staticPage.locator(".art picture img").waitFor();
  await staticPage.locator(".faq summary").first().click();
  await staticPage.locator(".faq details[open]").waitFor();
  await staticPage.locator(".hero .btn.gold").click();
  await staticPage.waitForURL("**/contact#consultation");
  console.log("Server-rendered image, FAQ and consultation link work without JavaScript.");
} finally {
  await browser.close();
}
