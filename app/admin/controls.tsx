"use client";

import { useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { type AdminAction, type Feedback } from "@/lib/admin/model";
import { enrolAuthenticator, verifyCode } from "./auth-actions";

export function SaveForm({
  action,
  children,
  label = "Save changes",
  danger = false,
}: {
  action: AdminAction;
  children: ReactNode;
  label?: string;
  danger?: boolean;
}) {
  const [result, setResult] = useState<Feedback>({});
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <form
      method="post"
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        setResult({});
        start(async () => {
          try {
            const next = await action(form);
            if (next.destination) {
              // Discard any in-memory router cache tied to a previous auth session.
              if (next.destination === "/admin") window.location.replace("/admin");
              else router.replace(next.destination);
            } else {
              setResult(next);
              if (next.message) router.refresh();
            }
          } catch {
            setResult({ error: "Unable to reach the server. Check the connection and try again." });
          }
        });
      }}
    >
      <fieldset disabled={pending} className="ad-fields">
        {children}
        <div className="ad-actions">
          <button className={danger ? "ad-button ad-danger" : "ad-button"} type="submit">
            {pending ? "Working…" : label}
          </button>
          <span role="status" className={result.error ? "ad-error" : "ad-success"}>
            {result.error || result.message}
          </span>
        </div>
      </fieldset>
    </form>
  );
}

export function VerifyForm({ factors }: { factors: { id: string; name: string }[] }) {
  if (!factors.length) return <p>Request an authenticator app factor from your administrator.</p>;
  return (
    <SaveForm action={verifyCode} label="Verify code">
      {factors.length === 1 ? (
        <input type="hidden" name="factorId" value={factors[0].id} />
      ) : (
        <label>
          Authenticator
          <select name="factorId">
            {factors.map((factor) => (
              <option key={factor.id} value={factor.id}>
                {factor.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <label>
        Six-digit code
        <input
          name="code"
          required
          inputMode="numeric"
          pattern="[0-9]{6}"
          maxLength={6}
          autoComplete="one-time-code"
        />
      </label>
    </SaveForm>
  );
}

export function EnrolForm() {
  const [state, setState] = useState<Feedback>({});
  const [pending, start] = useTransition();
  const factor = state.factor;
  if (factor)
    return (
      <div className="ad-fields">
        <p>
          Scan this QR code with an authenticator app, or enter the setup key manually. Keep this key private.
        </p>
        {/* Supabase supplies a transient data URI containing the enrolment secret. Never proxy or cache it. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img width={200} height={200} src={factor.qr} alt="Authenticator setup code" />
        <details>
          <summary>Show setup key</summary>
          <code>{factor.secret}</code>
        </details>
        <VerifyForm factors={[{ id: factor.id, name: "Secure Hind Pay" }]} />
      </div>
    );
  return (
    <div className="ad-actions">
      <button
        type="button"
        className="ad-button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            try {
              setState(await enrolAuthenticator());
            } catch {
              setState({ error: "Unable to start setup. Please try again." });
            }
          })
        }
      >
        {pending ? "Connecting…" : "Set up authenticator"}
      </button>
      <span role="status" className="ad-error">
        {state.error}
      </span>
    </div>
  );
}
