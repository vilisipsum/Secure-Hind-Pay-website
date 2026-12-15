import { createHmac } from "node:crypto";
import { isIP } from "node:net";

export function isLoopback(host: string) {
  return /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(host);
}

// Vercel sets x-vercel-forwarded-for at its edge. For other hosts the operator
// must explicitly name a header the trusted reverse proxy always overwrites.
export function clientIP(headers: Headers, trustedHeader: string | undefined) {
  if (!trustedHeader) return null;
  const raw = headers.get(trustedHeader)?.trim();
  if (!raw || !isIP(raw)) return null;
  return isIP(raw) === 6 ? new URL("http://[" + raw + "]").hostname.slice(1, -1) : raw;
}

export function rateKey(ip: string, secret: string) {
  return createHmac("sha256", secret).update(ip).digest("hex");
}

export function localLimiter() {
  const hits = new Map<string, { expires: number; count: number }>();
  return (key: string, now = Date.now()) => {
    for (const [id, entry] of hits) if (entry.expires <= now) hits.delete(id);
    const bucket = hits.get(key) ?? { count: 0, expires: now + 900_000 };
    hits.set(key, bucket);
    return ++bucket.count <= 5;
  };
}

export async function verifyChallenge(response: string, secret: string, hostname: string, http = fetch) {
  if (!response || response.length > 2048 || !secret) return false;
  const result = await http("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body: new URLSearchParams({ response, secret }),
    signal: AbortSignal.timeout(5000),
    cache: "no-store",
  });
  if (!result.ok) throw new Error("Verification unavailable");
  const data = await result.json();
  return data?.success === true && data.hostname === hostname;
}

export class BodyTooLarge extends Error {}

// Enforce the cap even on streamed bodies with no Content-Length.
export async function readSubmission(request: Request): Promise<unknown> {
  const limit = 24 * 1024;
  if (Number(request.headers.get("content-length")) > limit) throw new BodyTooLarge();
  if (!request.body) return null;
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel();
      throw new BodyTooLarge();
    }
    chunks.push(value);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}
