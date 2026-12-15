"use client";

import { PhoneCall } from "lucide-react";
import { useState, type FormEvent } from "react";
import { callbackSchema } from "@/lib/leads/schema";
import { Field, fieldErrors, focusInvalid, type Errors } from "./Fields";
import { Confirmation, Consent, PreferredTime, useRequest } from "./Request";
import css from "./forms.module.css";

export function CallbackForm() {
  const request = useRequest("callback");
  const [preferredTime, setPreferredTime] = useState("");
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  if (request.result) return <Confirmation result={request.result} id="callback" />;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    request.start();
    const form = new FormData(event.currentTarget);
    const validation = callbackSchema.safeParse({
      name: form.get("name"),
      mobile: form.get("mobile"),
      preferredTime,
      consent,
    });
    if (!validation.success) {
      setErrors(fieldErrors(validation.error.issues));
      focusInvalid(event.currentTarget);
      return;
    }
    setErrors({});
    await request.send(validation.data);
  }

  return (
    <form
      id="callback"
      method="post"
      className={css.card}
      onSubmit={submit}
      noValidate
      aria-labelledby="callback-title"
      aria-busy={request.busy}
      onChange={(event) => {
        request.start();
        const name = event.target.getAttribute("name");
        if (name) setErrors({ ...errors, [name]: "" });
      }}
    >
      <h2 id="callback-title" className={css.heading}>
        Request a callback
      </h2>
      <Field
        id="callback-name"
        name="name"
        label="Full name"
        autoComplete="name"
        required
        maxLength={100}
        error={errors.name}
      />
      <Field
        id="callback-mobile"
        name="mobile"
        label="Mobile number"
        placeholder="10 digits"
        autoComplete="tel-national"
        type="tel"
        inputMode="numeric"
        required
        maxLength={10}
        error={errors.mobile}
      />
      <PreferredTime
        prefix="callback"
        value={preferredTime}
        error={errors.preferredTime}
        onChange={setPreferredTime}
      />
      <Consent prefix="callback" checked={consent} error={errors.consent} onChange={setConsent} />
      {request.verification}
      <button className={css.primary} type="submit" disabled={request.busy}>
        <PhoneCall size={17} aria-hidden="true" /> {request.busy ? "Sending…" : "Request a callback"}
      </button>
      <noscript>Enable JavaScript to submit this form.</noscript>
    </form>
  );
}
