import assert from "node:assert/strict";
import test from "node:test";
import { sanitizeArticle } from "../lib/admin/article";
import { cell, toCSV } from "../lib/admin/csv";
import { filterSchema } from "../lib/admin/model";

test("article formatting survives sanitization without embedded code or unsafe URLs", () => {
  const clean = sanitizeArticle(
    '<h2>Rooftop guide</h2><script>alert(1)</script><p onclick="bad()">Check <strong>your bill</strong>.</p>' +
      '<a href="javascript:bad()">unsafe</a><a href="//example.com">external</a><a href="/contact">Contact</a>' +
      '<iframe src="https://example.com"></iframe><img src="bogus" onerror="bad()">',
  );
  assert.equal(
    clean,
    "<h2>Rooftop guide</h2><p>Check <strong>your bill</strong>.</p>" +
      '<a>unsafe</a><a>external</a><a href="/contact">Contact</a>',
  );
  assert.equal(sanitizeArticle(clean), clean);
});

test("CSV export preserves quotes, newlines and JSON while escaping formula prefixes", () => {
  for (const prefix of ["=", "  +", "-", "@", "\t", "\r", "\n", "＋", "＝", "－", "＠"]) {
    assert.ok(cell(prefix + "value").startsWith("\"'"));
  }
  assert.equal(
    toCSV(["note", "details"], [{ note: 'a, "b"\nc', details: { amount: 1 } }]),
    '\uFEFF"note","details"\r\n"a, ""b""\nc","{""amount"":1}"\r\n',
  );
});

test("lead search accepts local names and email but rejects raw filter syntax or unknown statuses", () => {
  for (const q of ["सूर्य", "user+test@example.com", "0000000000", "Navi Mumbai"]) {
    assert.ok(filterSchema.safeParse({ q, status: "Proposal Sent" }).success);
  }
  for (const q of ["*", "%", "a(b)", "a,b", "a".repeat(81)]) {
    assert.equal(filterSchema.safeParse({ q, status: "" }).success, false);
  }
  assert.equal(filterSchema.safeParse({ q: "", status: "unknown" }).success, false);
});
