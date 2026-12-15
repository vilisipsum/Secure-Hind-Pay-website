"use client";

import { ArrowLeft, ArrowRight, Check, ChevronRight, FileCheck2 } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { estimateDisclaimer } from "@/config/calculator";
import {
  contactSchema,
  electricitySchema,
  leadSchema,
  propertySchema,
  requirementsSchema,
} from "@/lib/leads/schema";
import { track } from "./analytics";
import { useDraft, type Draft } from "./draft";
import { ErrorText, Field, fieldErrors, focusInvalid, PropertyPicker, type Errors } from "./Fields";
import { Confirmation, Consent, PreferredTime, useRequest } from "./Request";
import css from "./forms.module.css";

const steps = [
  { name: "Property", title: "Where would you like solar?", schema: propertySchema },
  { name: "Electricity", title: "How much electricity do you use?", schema: electricitySchema },
  { name: "Contact", title: "How can we reach you?", schema: contactSchema },
  { name: "Requirements", title: "What would you like to discuss?", schema: requirementsSchema },
];

type Props = { services?: readonly { value: string; label: string }[]; defaultService?: string };
type TextKey = Exclude<keyof Draft, "propertyType" | "step" | "sameNumber" | "quote">;

export function LeadForm({ services = [], defaultService = "" }: Props) {
  const { data, update, clear } = useDraft();
  const { step, quote } = data;
  const [errors, setErrors] = useState<Errors>({});
  const [consent, setConsent] = useState(false);
  const request = useRequest("consultation");
  const heading = useRef<HTMLHeadingElement>(null);

  if (request.result) return <Confirmation result={request.result} id="consultation" />;

  const selected = defaultService && defaultService !== data.servicePage ? defaultService : data.solution;
  const solution = services.some(({ value }) => value === selected) ? selected : "unsure";

  function go(next: number) {
    setErrors({});
    setConsent(false);
    request.resetChallenge();
    update({ step: next });
    requestAnimationFrame(() => heading.current?.focus());
  }

  function change(field: TextKey, value: string) {
    update({
      [field]: value,
      ...(field === "monthlyBill" || field === "consumption" ? { quote: undefined } : {}),
      ...(field === "solution" ? { servicePage: defaultService } : {}),
    });
    setErrors({ ...errors, [field]: "" });
  }

  function input(field: TextKey) {
    return {
      id: "lead-" + field,
      name: field,
      value: data[field],
      required: true,
      error: errors[field],
      onChange: (event: React.ChangeEvent<HTMLInputElement>) => change(field, event.target.value),
    };
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (request.busy) return;
    request.start();
    const values = {
      ...data,
      solution,
      consent,
      monthlyBill: Number(data.monthlyBill),
      consumption: data.consumption === "" ? undefined : Number(data.consumption),
      whatsapp: data.sameNumber ? data.mobile : data.whatsapp,
    };
    const validation = steps[step].schema.safeParse(values);
    if (!validation.success) {
      setErrors(fieldErrors(validation.error.issues));
      focusInvalid(event.currentTarget);
      return;
    }
    if (step < steps.length - 1) {
      track("form_step_complete", "consultation", step + 1);
      go(step + 1);
      return;
    }
    const payload = leadSchema.safeParse(values);
    if (!payload.success) {
      const invalidStep = steps.findIndex(({ schema }) => !schema.safeParse(values).success);
      go(Math.max(0, invalidStep));
      setErrors(fieldErrors(payload.error.issues));
      focusInvalid(event.currentTarget);
      return;
    }
    setErrors({});
    if (await request.send(payload.data)) {
      track("form_step_complete", "consultation", 4);
      clear();
    }
  }

  return (
    <form
      className={css.card}
      id="consultation"
      method="post"
      noValidate
      aria-labelledby="consult-title"
      onChange={request.start}
      onSubmit={submit}
      aria-busy={request.busy}
    >
      <div>
        <h2 className={css.heading} id="consult-title">
          Request a consultation
        </h2>
        <div className={css.progressLabel}>
          <strong>{steps[step].name}</strong>
          <span>
            Step {step + 1} of {steps.length}
          </span>
        </div>
        <div
          className={css.progress}
          role="progressbar"
          aria-label="Consultation progress"
          aria-valuemin={0}
          aria-valuenow={step + 1}
          aria-valuemax={steps.length}
        >
          {steps.map(({ name }, i) => (
            <span key={name} data-active={i <= step} />
          ))}
        </div>
      </div>

      <h3 ref={heading} tabIndex={-1} className={css.stepTitle}>
        {steps[step].title}
      </h3>
      {quote && (
        <div className={css.quoteNote}>
          <FileCheck2 size={18} aria-hidden="true" />
          <span>
            Your {Number(quote.recommendedKw.toFixed(3))} kW calculator result is attached.{" "}
            {estimateDisclaimer}
          </span>
        </div>
      )}

      {step === 0 && (
        <PropertyPicker
          id="lead-property"
          value={data.propertyType}
          error={errors.propertyType}
          select={(propertyType) => {
            update({ propertyType, quote: data.propertyType === propertyType ? quote : undefined });
            setErrors({});
          }}
        />
      )}

      {step === 1 && (
        <>
          <div className={css.pair}>
            <Field
              {...input("monthlyBill")}
              label="Monthly bill"
              unit="₹"
              placeholder="Amount"
              type="number"
              min={1}
              step="any"
              inputMode="decimal"
            />
            <Field
              {...input("consumption")}
              label="Monthly use (optional)"
              unit="kWh"
              placeholder="Units"
              type="number"
              min={1}
              step="any"
              inputMode="decimal"
              required={false}
            />
          </div>
          <p className={css.tip}>
            Your most recent electricity bill lists the amount and units used.
            {quote && " Changing these figures will remove the attached estimate."}
          </p>
        </>
      )}

      {step === 2 && (
        <>
          <div className={css.pair}>
            <Field {...input("name")} label="Full name" autoComplete="name" maxLength={100} />
            <Field
              {...input("mobile")}
              label="Mobile number"
              autoComplete="tel-national"
              maxLength={10}
              placeholder="10 digits"
              type="tel"
              inputMode="numeric"
            />
          </div>
          <label className={css.checkbox}>
            <input
              type="checkbox"
              name="sameNumber"
              checked={data.sameNumber}
              onChange={(event) => {
                update({ sameNumber: event.target.checked });
                setErrors({ ...errors, whatsapp: "" });
              }}
            />
            <span>WhatsApp number is the same as mobile</span>
          </label>
          {!data.sameNumber && (
            <Field
              {...input("whatsapp")}
              type="tel"
              label="WhatsApp number"
              inputMode="numeric"
              autoComplete="off"
              maxLength={10}
              placeholder="10 digits"
            />
          )}
          <Field
            {...input("email")}
            label="Email address"
            type="email"
            inputMode="email"
            autoComplete="email"
            maxLength={254}
          />
          <div className={css.pair}>
            <Field {...input("city")} label="City" maxLength={100} autoComplete="address-level2" />
            <Field
              {...input("pin")}
              label="PIN code"
              inputMode="numeric"
              placeholder="6 digits"
              maxLength={6}
              autoComplete="postal-code"
            />
          </div>
        </>
      )}

      {step === 3 && (
        <>
          <div className={css.pair}>
            <div className={css.field}>
              <label htmlFor="lead-solution">Solution</label>
              <select
                id="lead-solution"
                name="solution"
                required
                value={solution}
                onChange={(event) => change("solution", event.target.value)}
                aria-invalid={Boolean(errors.solution)}
                aria-describedby={errors.solution ? "lead-solution-error" : undefined}
              >
                {services.map((item) => (
                  <option value={item.value} key={item.value}>
                    {item.label}
                  </option>
                ))}
                <option value="unsure">Help me choose</option>
              </select>
              <ErrorText id="lead-solution" error={errors.solution} />
            </div>
            <PreferredTime
              prefix="lead"
              value={data.preferredTime}
              error={errors.preferredTime}
              onChange={(value) => change("preferredTime", value)}
            />
          </div>
          <div className={css.field}>
            <label htmlFor="lead-message">Message (optional)</label>
            <textarea
              id="lead-message"
              name="message"
              value={data.message}
              maxLength={1500}
              rows={3}
              aria-invalid={Boolean(errors.message)}
              aria-describedby={errors.message ? "lead-message-error" : undefined}
              onChange={(event) => change("message", event.target.value)}
              placeholder="Anything we should know about your roof or electricity needs?"
            />
            <ErrorText id="lead-message" error={errors.message} />
          </div>
          <Consent
            prefix="lead"
            checked={consent}
            error={errors.consent}
            onChange={(value) => {
              setConsent(value);
              setErrors({ ...errors, consent: "" });
            }}
          />
          {request.verification}
        </>
      )}

      <div className={css.actions}>
        {step > 0 && (
          <button
            className={css.secondary}
            type="button"
            disabled={request.busy}
            onClick={() => go(step - 1)}
          >
            <ArrowLeft size={17} aria-hidden="true" /> Back
          </button>
        )}
        <button className={css.primary} type="submit" disabled={request.busy}>
          {step < 3 ? (
            <>
              Continue <ChevronRight size={18} aria-hidden="true" />
            </>
          ) : request.busy ? (
            <>
              Sending <Check size={18} aria-hidden="true" />
            </>
          ) : (
            <>
              Request My Free Solar Consultation <ArrowRight size={17} aria-hidden="true" />
            </>
          )}
        </button>
      </div>
      {(step > 0 || data.propertyType) && (
        <div className={css.draft}>
          <span>Draft saved for this tab</span>
          <button
            type="button"
            disabled={request.busy}
            onClick={() => {
              clear();
              setErrors({});
              setConsent(false);
              request.resetChallenge();
              heading.current?.focus();
            }}
          >
            Clear draft
          </button>
        </div>
      )}
      <noscript>Enable JavaScript to submit this form.</noscript>
    </form>
  );
}
