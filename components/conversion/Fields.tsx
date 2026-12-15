import { Building2, House, Warehouse } from "lucide-react";
import type { InputHTMLAttributes, ReactNode } from "react";
import { propertyTypes } from "@/config/calculator";
import css from "./forms.module.css";

export type Errors = Record<string, string>;

export function fieldErrors(issues: readonly { path: readonly PropertyKey[]; message: string }[]) {
  const errors: Errors = {};
  for (const issue of issues) {
    const name = String(issue.path[0]);
    errors[name] ??= issue.message;
  }
  return errors;
}

export function focusInvalid(form: HTMLFormElement) {
  requestAnimationFrame(() =>
    form
      .querySelector<HTMLElement>(
        '[aria-invalid="true"] input, input[aria-invalid="true"], select[aria-invalid="true"], textarea[aria-invalid="true"]',
      )
      ?.focus(),
  );
}

export function ErrorText({ id, error }: { id: string; error?: string }) {
  return error ? (
    <span className={css.error} id={id + "-error"}>
      {error}
    </span>
  ) : null;
}

type Props = InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  label: string;
  error?: string;
  unit?: string;
  accessory?: ReactNode;
};
export function Field({ id, label, error, unit, accessory, ...attrs }: Props) {
  return (
    <div className={css.field}>
      <div className={css.fieldTitle}>
        <label htmlFor={id}>
          {label}
          {unit && <span className={css.srOnly}> ({unit})</span>}
        </label>
        {accessory}
      </div>
      <div className={css.input}>
        <input
          {...attrs}
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? id + "-error" : undefined}
        />
        {unit && <span aria-hidden="true">{unit}</span>}
      </div>
      <ErrorText id={id} error={error} />
    </div>
  );
}

type Property = (typeof propertyTypes)[number];
const propertyIcons = { Home: House, Business: Building2, Other: Warehouse };

export function PropertyPicker({
  id,
  value,
  select,
  error,
  compact,
}: {
  id: string;
  value: Property | "";
  select: (value: Property) => void;
  error?: string;
  compact?: boolean;
}) {
  return (
    <fieldset className={css.field}>
      <legend id={id + "-label"}>Property type</legend>
      <div
        className={compact ? css.compact : css.properties}
        role="radiogroup"
        aria-labelledby={id + "-label"}
        aria-required="true"
        aria-invalid={Boolean(error)}
        aria-describedby={error ? id + "-error" : undefined}
      >
        {propertyTypes.map((type) => {
          const Icon = propertyIcons[type];
          return (
            <label key={type}>
              <input
                type="radio"
                name="propertyType"
                value={type}
                required
                checked={value === type}
                aria-describedby={error ? id + "-error" : undefined}
                className={css.srOnly}
                onChange={() => select(type)}
              />
              <Icon size={compact ? 17 : 23} aria-hidden="true" />
              {type}
            </label>
          );
        })}
      </div>
      <ErrorText id={id} error={error} />
    </fieldset>
  );
}
