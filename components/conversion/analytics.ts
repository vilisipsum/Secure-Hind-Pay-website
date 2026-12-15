const measurementId = process.env.NEXT_PUBLIC_GA_ID?.trim();
export const hasAnalytics = Boolean(measurementId && /^G-[A-Z0-9]+$/i.test(measurementId));
export const choiceKey = "shp:analytics:v1";
export type Choice = "granted" | "denied";
type EventName =
  "form_start" | "form_step_complete" | "generate_lead" | "whatsapp_click" | "call_click" | "calculator_used";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    [key: `ga-disable-${string}`]: boolean;
  }
}

let enabled = false;
let loaded = false;
let lastPage = "";

export function currentChoice(): Choice | null {
  try {
    const stored = window.localStorage.getItem(choiceKey);
    return stored === "granted" || stored === "denied" ? stored : null;
  } catch {
    return null;
  }
}

export function configureAnalytics(choice: Choice | null) {
  if (!hasAnalytics) return;
  const wasEnabled = enabled;
  enabled = choice === "granted";
  window[`ga-disable-${measurementId}`] = !enabled;
  if (!enabled) {
    if (wasEnabled) window.gtag?.("consent", "update", { analytics_storage: "denied" });
    lastPage = "";
    if (choice === "denied") {
      for (const cookie of document.cookie.split(";")) {
        const key = cookie.split("=")[0].trim();
        if (/^_ga(?:_|$)/.test(key)) document.cookie = key + "=; Path=/; Max-Age=0; SameSite=Lax";
      }
    }
    return;
  }
  if (loaded) {
    if (!wasEnabled) window.gtag?.("consent", "update", { analytics_storage: "granted" });
    return;
  }
  loaded = true;
  window.dataLayer ??= [];
  window.gtag = function gtag() {
    // Google's loader consumes the original arguments object.
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments);
  };
  window.gtag("consent", "default", {
    analytics_storage: "denied",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });
  window.gtag("consent", "update", { analytics_storage: "granted" });
  window.gtag("js", new Date());
  window.gtag("config", measurementId, {
    send_page_view: false,
    cookie_domain: "none",
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });
  const script = document.createElement("script");
  script.src = "https://www.googletagmanager.com/gtag/js?id=" + measurementId;
  script.async = true;
  document.head.append(script);
}

export function trackPage() {
  if (!enabled || lastPage === window.location.pathname) return;
  lastPage = window.location.pathname;
  window.gtag?.("event", "page_view", { page_location: window.location.origin + lastPage });
}

export function track(event: EventName, form?: "consultation" | "callback", step?: number) {
  if (!enabled) return;
  window.gtag?.("event", event, {
    page_location: window.location.origin + window.location.pathname,
    ...(form && { form_name: form }),
    ...(step && { step }),
  });
}
