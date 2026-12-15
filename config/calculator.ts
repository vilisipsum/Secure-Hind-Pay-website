import { z } from "zod";

export const defaultAssumptions = {
  generationPerKw: 120,
  areaPerKw: 100,
  costMinPerKw: null,
  costMaxPerKw: null,
};

const unitCost = z.number().positive().max(10_000_000).nullable();
export const assumptionsSchema = z
  .object({
    generationPerKw: z.number().min(1).max(500),
    areaPerKw: z.number().min(1).max(1_000),
    costMinPerKw: unitCost,
    costMaxPerKw: unitCost,
  })
  .refine(
    ({ costMinPerKw: low, costMaxPerKw: high }) =>
      (low === null && high === null) || (low !== null && high !== null && low <= high),
    {
      message: "Leave both prices blank or enter an ordered range of prices per kW.",
      path: ["costMaxPerKw"],
    },
  );

export type CalculatorAssumptions = z.infer<typeof assumptionsSchema>;

export const areaUnits = ["sq ft", "sq m"] as const;
export type AreaUnit = (typeof areaUnits)[number];
export const propertyTypes = ["Home", "Business", "Other"] as const;
export const estimateDisclaimer = "These are indicative estimates, not a quotation or guarantee.";
export const pricingPlaceholder = "[EDIT: business pricing]";

// One international foot is exactly 0.3048 m.
export function convertArea(value: number, from: AreaUnit, to: AreaUnit) {
  const squareMetresPerFoot = 0.3048 ** 2;
  if (from === to) return value;
  return to === "sq m" ? value * squareMetresPerFoot : value / squareMetresPerFoot;
}

export const calculatorSchema = z.object({
  monthlyBill: z
    .number()
    .min(1, "Enter a bill of at least ₹1.")
    .max(10_000_000, "Enter a bill up to ₹1 crore."),
  consumption: z.number().min(1, "Enter at least 1 kWh.").max(1_000_000, "Enter up to 10,00,000 kWh."),
  tariff: z.number().min(0.01, "Enter your tariff in ₹ per kWh.").max(1_000, "Enter up to ₹1,000 per kWh."),
  areaSqFt: z
    .number()
    .min(1, "Enter usable roof area of at least 1 sq ft.")
    .max(10_000_000, "Enter up to 1,00,00,000 sq ft."),
});

export type CalculatorInput = z.infer<typeof calculatorSchema>;

/** Preserve full precision until display. Tariff offsets can never exceed the bill. */
export function calculateSolar(
  input: CalculatorInput,
  assumptions: CalculatorAssumptions = defaultAssumptions,
) {
  const { monthlyBill, consumption, tariff, areaSqFt } = calculatorSchema.parse(input);
  const { generationPerKw, areaPerKw, costMinPerKw, costMaxPerKw } = assumptionsSchema.parse(assumptions);
  const recommendedKw = Math.min(consumption / generationPerKw, areaSqFt / areaPerKw);
  const generationKwh = recommendedKw * generationPerKw;
  const monthlySavings = Math.min(monthlyBill, Math.min(consumption, generationKwh) * tariff);
  const annualSavings = monthlySavings * 12;
  const costMin = costMinPerKw === null ? null : recommendedKw * costMinPerKw;
  const costMax = costMaxPerKw === null ? null : recommendedKw * costMaxPerKw;
  return {
    monthlyBill,
    consumption,
    tariff,
    areaSqFt,
    recommendedKw,
    generationKwh,
    monthlySavings,
    annualSavings,
    costMin,
    costMax,
    paybackMin: costMin === null ? null : costMin / annualSavings,
    paybackMax: costMax === null ? null : costMax / annualSavings,
  };
}
