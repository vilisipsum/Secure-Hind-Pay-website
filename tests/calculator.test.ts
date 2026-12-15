import { test } from "node:test";
import assert from "node:assert/strict";
import { calculateSolar, convertArea, defaultAssumptions } from "../config/calculator";
import { quoteSchema } from "../lib/leads/schema";

const input = { monthlyBill: 3_000, consumption: 360, tariff: 8, areaSqFt: 600 };
const pricing = { ...defaultAssumptions, costMinPerKw: 48_000, costMaxPerKw: 60_000 };

test("demand limits capacity and unconfigured pricing creates no invented results", () => {
  const estimate = calculateSolar(input);
  assert.deepEqual(estimate, {
    ...input,
    recommendedKw: 3,
    generationKwh: 360,
    monthlySavings: 2_880,
    annualSavings: 34_560,
    costMin: null,
    costMax: null,
    paybackMin: null,
    paybackMax: null,
  });
  assert.equal(quoteSchema.safeParse(estimate).success, true);
});

test("usable area limits capacity, including fractional kW, and produces cost and payback ranges", () => {
  const estimate = calculateSolar({ ...input, areaSqFt: 125 }, pricing);
  assert.equal(estimate.recommendedKw, 1.25);
  assert.equal(estimate.generationKwh, 150);
  assert.equal(estimate.monthlySavings, 1_200);
  assert.equal(estimate.annualSavings, 14_400);
  assert.equal(estimate.costMin, 60_000);
  assert.equal(estimate.costMax, 75_000);
  assert.equal(estimate.paybackMin, 60_000 / 14_400);
  assert.equal(estimate.paybackMax, 75_000 / 14_400);
  assert.equal(quoteSchema.safeParse(estimate).success, true);
});

test("bill cap applies before projecting annual savings and payback", () => {
  const estimate = calculateSolar({ ...input, monthlyBill: 1_000 }, pricing);
  assert.equal(estimate.monthlySavings, 1_000);
  assert.equal(estimate.annualSavings, 12_000);
  assert.equal(estimate.paybackMin, 12);
  assert.equal(estimate.paybackMax, 15);
});

test("regional generation and usable area assumptions are respected", () => {
  const estimate = calculateSolar(input, { ...pricing, generationPerKw: 100, areaPerKw: 200 });
  assert.equal(estimate.recommendedKw, 3);
  assert.equal(estimate.generationKwh, 300);
  assert.equal(estimate.monthlySavings, 2_400);
});

test("area conversion round-trips and is stable for the same unit", () => {
  const metres = convertArea(500, "sq ft", "sq m");
  assert.ok(Math.abs(metres - 46.45152) < 1e-9);
  assert.ok(Math.abs(convertArea(metres, "sq m", "sq ft") - 500) < 1e-9);
  assert.equal(convertArea(90, "sq m", "sq m"), 90);
});

test("blank, invalid and out-of-range values cannot produce a result", () => {
  for (const field of Object.keys(input)) {
    for (const invalid of ["", undefined, null, "0", 0, -1, Infinity, NaN, 1e15]) {
      assert.throws(() => calculateSolar({ ...input, [field]: invalid }));
    }
  }
  for (const override of [
    { generationPerKw: 0 },
    { areaPerKw: 0 },
    { costMinPerKw: null },
    { costMaxPerKw: null },
    { costMaxPerKw: 0 },
    { costMinPerKw: 70_000 },
  ])
    assert.throws(() => calculateSolar(input, { ...pricing, ...override }));
});
