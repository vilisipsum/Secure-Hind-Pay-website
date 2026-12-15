import lighthouse from "lighthouse";
import { launch } from "chrome-launcher";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
const edge = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const chrome = await launch({
  chromeFlags: ["--headless", "--no-first-run", "--no-default-browser-check"],
  chromePath: process.env.CHROME_PATH || (existsSync(edge) ? edge : undefined),
});
try {
  mkdirSync("qa-output", { recursive: true });
  const url = "http://127.0.0.1:" + (Number(process.env.PORT) || 3000) + "/";
  const { lhr, report } = await lighthouse(url, {
    port: chrome.port,
    output: "html",
    logLevel: "error",
    onlyCategories: ["performance", "accessibility", "best-practices", "seo"],
  });
  const score = Object.fromEntries(
    Object.entries(lhr.categories).map(([k, v]) => [k, Math.round(v.score * 100)]),
  );
  console.log(lhr.lighthouseVersion, lhr.configSettings.formFactor, score, lhr.runWarnings);
  for (const [k, a] of Object.entries(lhr.audits)) {
    if (
      [
        "largest-contentful-paint",
        "first-contentful-paint",
        "cumulative-layout-shift",
        "total-blocking-time",
        "speed-index",
      ].includes(k) ||
      (a.score !== null && a.score < 0.9)
    )
      console.log(k, a.displayValue || "", a.score);
  }
  writeFileSync("qa-output/lighthouse.html", report);
  writeFileSync("qa-output/lighthouse.json", JSON.stringify(lhr));
} finally {
  await chrome.kill();
}
