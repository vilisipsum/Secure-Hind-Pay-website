import assert from "node:assert/strict";
import test from "node:test";
import { resolveOrigin } from "../config/site";

const hosts = {
  VERCEL_URL: "preview.example.org",
  VERCEL_PROJECT_PRODUCTION_URL: "solar.example.org",
};

test("Vercel production uses the stable project domain or the generated deployment URL", () => {
  assert.equal(resolveOrigin({ ...hosts, VERCEL_ENV: "production" }), "https://solar.example.org");
  assert.equal(
    resolveOrigin({ VERCEL_ENV: "production", VERCEL_URL: hosts.VERCEL_URL }),
    "https://preview.example.org",
  );
});

test("preview metadata and forms use the preview domain unless explicitly configured", () => {
  const preview = { ...hosts, VERCEL_ENV: "preview" };
  assert.equal(resolveOrigin(preview), "https://preview.example.org");
  assert.equal(
    resolveOrigin({ ...preview, NEXT_PUBLIC_SITE_URL: "https://staging.example.org/" }),
    "https://staging.example.org",
  );
});

test("an empty site URL keeps the loopback default during local development", () => {
  assert.equal(resolveOrigin({ NEXT_PUBLIC_SITE_URL: "" }), "http://localhost:3000");
});
