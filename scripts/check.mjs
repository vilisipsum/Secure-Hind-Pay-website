import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { strict as assert } from "node:assert";

const address = "http://127.0.0.1:" + (Number(process.env.PORT) || 3000);
const edge = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const output = "qa-output";
mkdirSync(output, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || (existsSync(edge) ? edge : undefined),
  args: ["--enable-unsafe-swiftshader"],
});
const problems = [];
const report = [];
const check = (pass, ...desc) => {
  if (!pass) {
    problems.push(desc);
    console.warn("Issue:", ...desc);
  }
};
const tags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
// Let below-fold images load normally before taking a full-page reference.
async function capturePage(page, file) {
  for (const image of await page.locator("main img[loading=lazy]").all()) {
    if ((await image.count()) === 0) continue;
    await image.scrollIntoViewIfNeeded();
    await image.evaluate((img) => img.decode());
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(1400);
  await page.screenshot({ path: output + "/" + file, fullPage: true });
}
async function checkClearance(page, canvas, controls) {
  const model = await page.locator(canvas).boundingBox();
  const buttons = await page.locator(controls).boundingBox();
  check(model && buttons && model.y + model.height <= buttons.y, canvas, "toolbar obscures canvas");
}
async function validate(page, route) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  check(overflow === 0, route, "overflow", overflow);
  check((await page.locator("h1").count()) === 1, route, "H1");
  const axe = await new AxeBuilder({ page }).withTags(tags).analyze();
  const violations = axe.violations.map((v) => [
    v.id,
    v.nodes.slice(0, 4).map((n) => [n.target, n.failureSummary]),
  ]);
  check(!violations.length, route, JSON.stringify(violations));
  report.push({ route, violations, overflow });
}
try {
  const request = await browser.newContext({ baseURL: address });
  const sitemap = await (await request.request.get("/sitemap.xml")).text();
  const routes = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  assert(routes.length >= 10, "Missing routes in sitemap");
  const resources = new Set(routes);
  const desktop = await (
    await browser.newContext({ baseURL: address, viewport: { width: 1440, height: 900 } })
  ).newPage();
  desktop.on("pageerror", (error) => check(false, "desktop JS error", error.message));
  desktop.on("console", (msg) => {
    if (msg.type() === "error") console.log("console", msg.text().slice(0, 250));
  });
  await desktop.goto("/", { waitUntil: "load", timeout: 100000 });
  await desktop.evaluate(() => document.fonts.ready);
  await desktop.waitForTimeout(3200);
  await desktop.screenshot({ path: output + "/desktop.png" });
  await capturePage(desktop, "desktop-full.png");
  await validate(desktop, "desktop");
  await desktop.getByRole("button", { name: "Night", exact: true }).click();
  await desktop.locator(".alt-art").evaluate((img) => img.decode());
  await desktop.getByRole("button", { name: "Sunset", exact: true }).click();
  await desktop.locator(".spot-0 button").click();
  await desktop.keyboard.press("Escape");
  await desktop.locator("button.menu-trigger").first().click();
  await desktop.locator(".subnav a").first().waitFor();
  await desktop.keyboard.press("Escape");
  if (await desktop.locator("button.mode-link").count()) {
    await desktop.locator("button.mode-link").click();
    await desktop.locator(".hero-model canvas").waitFor();
    await desktop.waitForTimeout(1500);
    await checkClearance(desktop, ".hero-model canvas", ".model-tip");
    await desktop.screenshot({ path: output + "/house.png" });
    await desktop.locator(".hero-model").focus();
    await desktop.keyboard.press("ArrowRight");
    await desktop.keyboard.press("ArrowLeft");
    await desktop.locator("button.mode-link").click();
    await desktop.locator("#roof").scrollIntoViewIfNeeded();
    await desktop.locator(".viewer canvas").waitFor();
    await checkClearance(desktop, ".viewer canvas", ".rotate-controls");
    await desktop.getByRole("button", { name: "Zoom in" }).click();
    await desktop.getByRole("button", { name: "Zoom out" }).click();
    await desktop.getByRole("button", { name: "Rotate right" }).click();
    await desktop.waitForTimeout(1000);
    await desktop.locator("#roof").screenshot({ path: output + "/panel.png" });
    console.log("WebGL house & panel checked");
  } else console.log("WebGL fallback");
  await desktop.locator(".comparison input").focus();
  await desktop.keyboard.press("ArrowRight");
  assert.equal(await desktop.locator(".comparison input").inputValue(), "50");
  await desktop.close();
  const mobile = await (
    await browser.newContext({
      baseURL: address,
      viewport: { width: 360, height: 800 },
      isMobile: true,
      hasTouch: true,
      reducedMotion: "reduce",
    })
  ).newPage();
  mobile.on("pageerror", (error) => check(false, "mobile JS error", error.message));
  const titles = new Set();
  for (const route of [...routes, "/admin"]) {
    const resp = await mobile.goto(route, { timeout: 90000, waitUntil: "load" });
    assert.equal(resp.status(), 200, route);
    await mobile.evaluate(() => document.fonts.ready);
    if (route === "/") {
      await mobile.locator(".art picture img").evaluate((img) => img.decode());
      await mobile.waitForTimeout(500);
      await mobile.screenshot({ path: output + "/mobile.png" });
      await capturePage(mobile, "mobile-full.png");
      await mobile.getByRole("button", { name: "Open menu" }).click();
      await mobile.locator("button.menu-trigger").first().click();
      await mobile.keyboard.press("Escape");
      await mobile.keyboard.press("Escape");
      await mobile.locator("#roof").scrollIntoViewIfNeeded();
      await mobile.waitForTimeout(1200);
      assert.equal(await mobile.locator("canvas").count(), 0);
      await mobile.evaluate(() => scrollTo(0, 0));
    }
    if (route === "/contact" || route === "/solar-savings-calculator")
      await mobile.screenshot({ path: output + route + ".png", fullPage: true });
    const title = await mobile.title();
    check(!titles.has(title), route, "duplicate title", title);
    titles.add(title);
    if (route === "/admin") {
      check(
        (await mobile.locator("meta[name=robots]").getAttribute("content"))?.includes("noindex"),
        "admin is indexable",
      );
    } else {
      const data = await mobile.evaluate(() => ({
        links: [...document.links].map((a) => a.getAttribute("href")).filter((v) => v.startsWith("/")),
        canonical: document.querySelector("link[rel=canonical]")?.href,
        description: document.querySelector("meta[name=description]")?.content,
        schema: [...document.querySelectorAll('script[type="application/ld+json"]')].map(
          (el) => JSON.parse(el.innerText)["@type"],
        ),
      }));
      check(
        data.canonical && new URL(data.canonical).pathname === route && data.description,
        route,
        "metadata",
      );
      check(data.schema.length >= (route === "/" ? 1 : 2), route, "structured data");
      data.links.forEach((h) => resources.add(h));
    }
    await validate(mobile, route);
    console.log("Checked", route);
  }
  for (const h of resources) {
    const dest = new URL(h, address);
    check(routes.includes(dest.pathname), h, "internal target missing from sitemap");
    if (dest.hash) {
      await mobile.goto(dest.pathname);
      check((await mobile.locator(dest.hash).count()) === 1, h, "fragment target missing");
    }
  }
  for (const path of routes.filter((path) => !path.startsWith("/blog/"))) {
    const image = await request.request.get("/social?path=" + encodeURIComponent(path));
    const data = await image.body();
    const valid =
      image.ok() &&
      image.headers()["content-type"]?.startsWith("image/png") &&
      data.length > 24 &&
      data.readUInt32BE(16) === 1200 &&
      data.readUInt32BE(20) === 630;
    check(valid, "social preview", path);
    if (path === "/" && valid) writeFileSync(output + "/social.png", data);
  }
  const missing = await request.request.get("/missing-page");
  check(missing.status() === 404, "missing route status", missing.status());
} finally {
  await browser.close();
  writeFileSync(output + "/audit.json", JSON.stringify({ report, problems }, null, 2));
}
assert.equal(problems.length, 0);
