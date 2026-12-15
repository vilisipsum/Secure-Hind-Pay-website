import { test } from "node:test";
import assert from "node:assert/strict";
import { attribution, readSession, saveSession } from "../components/conversion/session";

test("capture only allowed campaign parameters and retain the source when the visitor moves to the quote", (t) => {
  const session = new Map<string, string>();
  const location = new URL(
    "https://example.invalid/?utm_source=solar&utm_medium=guide&mobile=private#contact",
  );
  const storage = {
    getItem: (key: string) => session.get(key) ?? null,
    setItem: (key: string, value: string) => session.set(key, value),
    removeItem: (key: string) => session.delete(key),
  };
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: { location, sessionStorage: storage },
  });
  Object.defineProperty(globalThis, "document", { configurable: true, value: { referrer: "" } });
  t.after(() => {
    Reflect.deleteProperty(globalThis, "window");
    Reflect.deleteProperty(globalThis, "document");
  });
  const campaign = { source: "solar", utm: { utm_source: "solar", utm_medium: "guide" } };
  assert.deepEqual(attribution(), { ...campaign, pageUrl: location.origin + "/" });
  location.href = "https://example.invalid/contact#consultation";
  assert.deepEqual(attribution(), { ...campaign, pageUrl: location.origin + "/contact" });
  assert.ok(!Array.from(session.values()).join("").includes("private"));
  saveSession("draft", "test");
  assert.equal(readSession("draft"), "test");
  saveSession("draft", null);
  assert.equal(readSession("draft"), null);
  Object.defineProperty(window, "sessionStorage", {
    get() {
      throw new Error("Storage blocked");
    },
  });
  saveSession("draft", "fallback");
  assert.equal(readSession("draft"), "fallback");
  saveSession("draft", null);
  assert.equal(readSession("draft"), null);
});

test("GA4 waits for consent and stops after withdrawal, including for calculator and lead events", async (t) => {
  const original = process.env.NEXT_PUBLIC_GA_ID;
  process.env.NEXT_PUBLIC_GA_ID = "G-TEST1234";
  const scripts: { src: string }[] = [];
  const location = new URL("https://example.invalid/solar-savings-calculator?irrelevant=private");
  Object.defineProperty(globalThis, "window", { configurable: true, value: { location } });
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: {
      createElement: () => ({}),
      head: { append: (node: { src: string }) => scripts.push(node) },
      cookie: "_ga=sample",
    },
  });
  t.after(() => {
    if (original === undefined) delete process.env.NEXT_PUBLIC_GA_ID;
    else process.env.NEXT_PUBLIC_GA_ID = original;
    Reflect.deleteProperty(globalThis, "window");
    Reflect.deleteProperty(globalThis, "document");
  });
  const { configureAnalytics, trackPage, track } = await import("../components/conversion/analytics");
  configureAnalytics(null);
  track("calculator_used");
  assert.equal(window.dataLayer, undefined);
  assert.equal(scripts.length, 0);
  configureAnalytics("granted");
  trackPage();
  trackPage();
  track("calculator_used");
  track("generate_lead", "consultation");
  const events = () => (window.dataLayer as unknown as IArguments[]).filter((args) => args[0] === "event");
  assert.equal(scripts.length, 1);
  assert.deepEqual(
    events().map((args) => args[1]),
    ["page_view", "calculator_used", "generate_lead"],
  );
  assert.ok(!JSON.stringify(events()).includes("private"));
  configureAnalytics("denied");
  track("whatsapp_click");
  assert.equal(events().length, 3);
  assert.equal(window["ga-disable-G-TEST1234"], true);
  assert.match(document.cookie, /Max-Age=0/);
});
