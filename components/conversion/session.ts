const cache = new Map<string, string>();

export function readSession(key: string) {
  const fallback = cache.get(key) ?? null;
  if (fallback !== null) return fallback;
  try {
    return window.sessionStorage.getItem(key);
  } catch {
    return fallback;
  }
}

export function saveSession(key: string, value: string | null) {
  cache.delete(key);
  try {
    if (value === null) window.sessionStorage.removeItem(key);
    else window.sessionStorage.setItem(key, value);
  } catch {
    // Continue in memory when storage is blocked.
    if (value !== null) cache.set(key, value);
  }
}

const sourceKey = "shp:source:v1";
const campaignFields = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "utm_id"];

function clean(value: string) {
  return value
    .replace(/\p{Cc}/gu, "")
    .trim()
    .slice(0, 180);
}

// Retain campaign fields across internal navigation, never arbitrary URL parameters.
export function attribution() {
  const pageUrl = window.location.origin + window.location.pathname;
  const params = new URLSearchParams(window.location.search);
  const saved = readSession(sourceKey);
  if (saved && !campaignFields.some((key) => params.has(key))) {
    try {
      const prior = JSON.parse(saved);
      if (prior?.source && typeof prior.source === "string")
        return { source: prior.source, utm: prior.utm, pageUrl };
    } catch {
      /* Replace a corrupt record. */
    }
  }
  const utm: Record<string, string> = {};
  for (const field of campaignFields) {
    const value = clean(params.get(field) ?? "");
    if (value) utm[field] = value;
  }
  const referrer = document.referrer ? new URL(document.referrer).hostname : "";
  const source = utm.utm_source || (referrer !== window.location.hostname && clean(referrer)) || "direct";
  saveSession(sourceKey, JSON.stringify({ source, utm }));
  return { source, utm, pageUrl };
}
