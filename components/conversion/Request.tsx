import Script from "next/script";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { CONSENT_TEXT, preferredTimes, type CallbackInput, type LeadInput } from "@/lib/leads/schema";
import { track } from "./analytics";
import { ErrorText } from "./Fields";
import { attribution } from "./session";
import css from "./forms.module.css";

const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
type Result = "sent" | "local";

declare global {
  interface Window {
    turnstile?: {
      render: (node: HTMLElement, options: Record<string, unknown>) => string;
      remove: (id: string) => void;
    };
  }
}

function Turnstile({ onChange }: { onChange: (value: string) => void }) {
  const node = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!ready || !node.current || !window.turnstile) return;
    const id = window.turnstile.render(node.current, {
      sitekey: siteKey,
      theme: "light",
      size: "compact",
      callback: (token: string) => {
        onChange(token);
        setFailed(false);
      },
      "expired-callback": () => onChange(""),
      "error-callback": () => {
        onChange("");
        setFailed(true);
      },
    });
    return () => window.turnstile?.remove(id);
  }, [ready, onChange]);

  return (
    <>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        onLoad={() => setReady(true)}
        onReady={() => setReady(true)}
        onError={() => setFailed(true)}
      />
      <div ref={node} />
      {failed && (
        <p className={css.error} role="alert">
          Verification could not load. Check your connection and refresh the page.
        </p>
      )}
    </>
  );
}

export function PreferredTime({
  prefix,
  value,
  onChange,
  error,
}: {
  prefix: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
}) {
  const id = prefix + "-preferredTime";
  return (
    <div className={css.field}>
      <label htmlFor={id}>Preferred time (IST)</label>
      <select
        id={id}
        name="preferredTime"
        required
        value={value}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? id + "-error" : undefined}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">Choose a time</option>
        {preferredTimes.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
      <ErrorText id={id} error={error} />
    </div>
  );
}

export function Consent({
  prefix,
  checked,
  onChange,
  error,
}: {
  prefix: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  error?: string;
}) {
  const id = prefix + "-consent";
  const [before, after] = CONSENT_TEXT.split("Privacy Policy");
  return (
    <div>
      <label className={css.checkbox}>
        <input
          id={id}
          name="consent"
          type="checkbox"
          checked={checked}
          required
          aria-invalid={Boolean(error)}
          aria-describedby={error ? id + "-error" : undefined}
          onChange={(event) => onChange(event.target.checked)}
        />
        <span>
          {before}
          <Link href="/privacy-policy" target="_blank" rel="noopener noreferrer">
            Privacy Policy
          </Link>
          {after}
        </span>
      </label>
      <ErrorText id={id} error={error} />
    </div>
  );
}

export function useRequest(kind: "consultation" | "callback") {
  const started = useRef(false);
  const submitting = useRef(false);
  const [token, setToken] = useState("");
  const [sequence, setSequence] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Result>();
  const botField = useRef<HTMLInputElement>(null);

  function start() {
    if (!started.current) track("form_start", kind);
    started.current = true;
  }

  function resetChallenge() {
    setError("");
    setToken("");
    setSequence((value) => value + 1);
  }

  async function send(body: LeadInput | CallbackInput) {
    if (submitting.current) return false;
    if (siteKey && !token) {
      setError("Please complete the verification first.");
      return false;
    }
    submitting.current = true;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(kind === "callback" ? "/api/callback" : "/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...body,
          ...attribution(),
          website: botField.current?.value ?? "",
          turnstileToken: token || undefined,
        }),
        signal: AbortSignal.timeout(30_000),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) {
        resetChallenge();
        setError(typeof data.error === "string" ? data.error : "Please check your details and try again.");
        return false;
      }
      if (!data.local) track("generate_lead", kind);
      setResult(data.local ? "local" : "sent");
      return true;
    } catch {
      resetChallenge();
      setError("We couldn’t confirm receipt. Check your connection before trying again.");
      return false;
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  const verification = (
    <>
      <div className={css.trap} aria-hidden="true">
        <label>
          Leave this field blank
          <input name="website" tabIndex={-1} autoComplete="off" ref={botField} />
        </label>
      </div>
      {siteKey && <Turnstile key={sequence} onChange={setToken} />}
      {error && (
        <p className={css.error} role="alert">
          {error}
        </p>
      )}
    </>
  );

  return { start, busy, result, send, verification, resetChallenge };
}

export function Confirmation({ result, id }: { result: Result; id: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  return (
    <div ref={ref} tabIndex={-1} id={id} className={css.card} role="status">
      <CheckCircle2 className={css.doneIcon} size={40} aria-hidden="true" />
      <h2 className={css.heading}>
        {result === "local" ? "Saved locally for testing" : "Thank you for your request"}
      </h2>
      <p>
        {result === "local"
          ? "This request is stored on the development server only. No message was sent to you or to Secure Hind Pay."
          : "Secure Hind Pay has received your details and your preferred time for a call."}
      </p>
    </div>
  );
}
