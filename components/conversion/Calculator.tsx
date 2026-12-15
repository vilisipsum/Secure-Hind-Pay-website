"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight, ChevronDown, SunMedium, Zap } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import {
  areaUnits,
  assumptionsSchema,
  calculateSolar,
  calculatorSchema,
  convertArea,
  defaultAssumptions,
  estimateDisclaimer,
  pricingPlaceholder,
  propertyTypes,
  type AreaUnit,
  type CalculatorAssumptions,
} from "@/config/calculator";
import { track } from "./analytics";
import { attachQuote } from "./draft";
import { Field, fieldErrors, focusInvalid, PropertyPicker, type Errors } from "./Fields";
import css from "./forms.module.css";

type Props = { preview?: boolean; assumptions?: CalculatorAssumptions };
type Estimate = ReturnType<typeof calculateSolar>;

const money = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});
const decimal = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });
const precise = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 3 });
const formatKw = (value: number) => precise.format(value) + " kW";
const formatMoney = (value: number) => (value > 0 && value < 0.01 ? "< ₹0.01" : money.format(value));
const blank = { monthlyBill: "", consumption: "", tariff: "", areaSqFt: "" };

function Result({ estimate }: { estimate: Estimate }) {
  const {
    recommendedKw,
    generationKwh,
    monthlySavings,
    annualSavings,
    costMin,
    costMax,
    paybackMin,
    paybackMax,
  } = estimate;
  return (
    <>
      <div className={css.figure}>
        <span>Recommended capacity</span>
        <strong>{formatKw(recommendedKw)}</strong>
      </div>
      <dl className={css.results}>
        <div>
          <dt>Monthly generation</dt>
          <dd>{precise.format(generationKwh)} kWh</dd>
        </div>
        <div>
          <dt>Monthly savings</dt>
          <dd>{formatMoney(monthlySavings)}</dd>
        </div>
        <div>
          <dt>Annual savings</dt>
          <dd>{formatMoney(annualSavings)}</dd>
        </div>
        <div>
          <dt>System cost</dt>
          <dd>
            {costMin !== null && costMax !== null
              ? formatMoney(costMin) + " – " + formatMoney(costMax)
              : pricingPlaceholder}
          </dd>
        </div>
        <div>
          <dt>Simple payback</dt>
          <dd>
            {paybackMin !== null && paybackMax !== null
              ? precise.format(paybackMin) + " – " + precise.format(paybackMax) + " years"
              : "Needs pricing"}
          </dd>
        </div>
      </dl>
    </>
  );
}

export function Calculator({ preview = false, assumptions = defaultAssumptions }: Props) {
  const config = assumptionsSchema.safeParse(assumptions).data ?? defaultAssumptions;
  const Heading = preview ? "h3" : "h2";
  const [property, setProperty] = useState<(typeof propertyTypes)[number]>("Home");
  const [unit, setUnit] = useState<AreaUnit>("sq ft");
  const [inputs, setInputs] = useState(blank);
  const [errors, setErrors] = useState<Errors>({});
  const [estimate, setEstimate] = useState<Estimate | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  function input(key: keyof typeof blank) {
    return {
      type: "number",
      min: "0",
      step: "any",
      inputMode: "decimal" as const,
      required: true,
      id: "calc-" + key,
      name: key,
      value: inputs[key],
      error: errors[key],
      onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
        const value = event.target.value;
        setInputs({ ...inputs, [key]: value });
        setErrors({ ...errors, [key]: "" });
        setEstimate(null);
      },
    };
  }

  function chooseUnit(next: AreaUnit) {
    if (unit === next) return;
    if (inputs.areaSqFt) {
      const value = convertArea(Number(inputs.areaSqFt), unit, next);
      setInputs({ ...inputs, areaSqFt: String(Number(value.toFixed(8))) });
    }
    setUnit(next);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = calculatorSchema.safeParse({
      monthlyBill: Number(inputs.monthlyBill),
      consumption: Number(inputs.consumption),
      tariff: Number(inputs.tariff),
      areaSqFt: convertArea(Number(inputs.areaSqFt), unit, "sq ft"),
    });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error.issues));
      focusInvalid(event.currentTarget);
      return;
    }
    setErrors({});
    setEstimate(calculateSolar(parsed.data, config));
    track("calculator_used");
    requestAnimationFrame(() => resultRef.current?.focus());
  }

  return (
    <div className={css.calculator}>
      <form
        className={css.calculatorInputs}
        method="post"
        onSubmit={submit}
        noValidate
        aria-label="Solar savings calculator"
      >
        <Heading className={css.heading}>Your electricity use</Heading>
        <PropertyPicker id="calc-property" value={property} select={setProperty} compact />
        <div className={css.pair}>
          <Field {...input("monthlyBill")} label="Monthly bill" placeholder="Amount" unit="₹" />
          <Field {...input("consumption")} label="Monthly use" placeholder="Units" unit="kWh" />
        </div>
        <Field
          {...input("areaSqFt")}
          label="Usable roof area"
          placeholder="Unshaded area"
          unit={unit}
          accessory={
            <div className={css.unitSwitch} role="group" aria-label="Area unit">
              {areaUnits.map((name) => (
                <button
                  type="button"
                  key={name}
                  aria-pressed={name === unit}
                  onClick={() => chooseUnit(name)}
                >
                  {name}
                </button>
              ))}
            </div>
          }
        />
        <Field {...input("tariff")} label="Electricity tariff" placeholder="Rate per unit" unit="₹/kWh" />
        <button className={css.primary} type="submit">
          Calculate my savings <ArrowRight size={18} aria-hidden="true" />
        </button>
        <noscript>Enable JavaScript to calculate savings in this browser.</noscript>
        <details className={css.assumptions}>
          <summary>
            Assumptions <ChevronDown size={17} aria-hidden="true" />
          </summary>
          <p>
            Each kW uses {decimal.format(config.areaPerKw)} sq ft and generates about{" "}
            {decimal.format(config.generationPerKw)} kWh per month. Your region, shade and roof orientation
            can change the output.
          </p>
          <p>
            Capacity is limited by your roof or your electricity use, whichever allows less. We cap the offset
            at actual use and savings at your bill. Use the energy charge on your bill, excluding fixed
            charges.
          </p>
          <p>
            Cost per kW{" "}
            {config.costMinPerKw !== null && config.costMaxPerKw !== null
              ? formatMoney(config.costMinPerKw) + " – " + formatMoney(config.costMaxPerKw)
              : pricingPlaceholder}
            . Simple payback divides upfront cost by annual savings. Financing, incentives, maintenance,
            export credits and changes in tariff or output are excluded.
          </p>
          <p>{estimateDisclaimer}</p>
        </details>
      </form>
      <div className={css.output} ref={resultRef} tabIndex={-1} role="region" aria-labelledby="calc-output">
        <Heading id="calc-output" className={css.heading}>
          <SunMedium size={24} aria-hidden="true" /> Your solar estimate
        </Heading>
        <div aria-live="polite" aria-atomic="true" className={css.outputBody}>
          {estimate ? (
            <Result estimate={estimate} />
          ) : (
            <div className={css.empty}>
              <span aria-hidden="true">
                <Zap size={36} strokeWidth={1.6} />
              </span>
              <strong>What could your roof generate?</strong>
              <p>
                Enter your roof area and the figures from a recent electricity bill to see capacity,
                generation and potential savings.
              </p>
            </div>
          )}
        </div>
        {estimate && (
          <Link
            href="/contact#consultation"
            className={css.gold}
            onClick={() => attachQuote(property, estimate)}
          >
            Get My Personalized Solar Quote <ArrowRight size={18} aria-hidden="true" />
          </Link>
        )}
        <p className={css.disclosure}>{estimateDisclaimer}</p>
        {preview && !estimate && (
          <Link className={css.fullLink} href="/solar-savings-calculator">
            Open full calculator <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        )}
      </div>
    </div>
  );
}
