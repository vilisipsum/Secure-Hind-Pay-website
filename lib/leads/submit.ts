import "server-only";
import { after } from "next/server";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { defaultAssumptions } from "@/config/calculator";
import { origin } from "@/config/site";
import { getSettings } from "@/lib/content";
import { createIntakeClient, isConfigured } from "@/lib/supabase/server";
import { notify } from "./notify";
import { intakeRecord } from "./record";
import { callbackSchema, leadSchema } from "./schema";
import {
  BodyTooLarge,
  clientIP,
  isLoopback,
  localLimiter,
  rateKey,
  readSubmission,
  verifyChallenge,
} from "./security";

type Table = "leads" | "callback_requests";
const developmentLimiter = localLimiter();
const headers = { "Cache-Control": "private, no-store" };

function reject(status: number, error: string) {
  return Response.json(
    { ok: false, error },
    {
      status,
      headers: status === 429 ? { ...headers, "Retry-After": "900" } : headers,
    },
  );
}
const unavailable = () => reject(503, "We can’t take requests at the moment. Please try again later.");
const limited = () => reject(429, "Too many requests. Please wait 15 minutes and try again.");

async function storeLocal(table: Table, record: ReturnType<typeof intakeRecord>) {
  const dir = path.join(process.cwd(), ".local-data", table);
  await mkdir(dir, { recursive: true, mode: 0o700 });
  await writeFile(
    path.join(dir, record.id + ".json"),
    JSON.stringify(
      {
        ...record,
        status: "New",
        created_at: new Date().toISOString(),
      },
      null,
      2,
    ),
    { encoding: "utf8", mode: 0o600, flag: "wx" },
  );
}

async function intake(request: Request, table: Table) {
  const host = request.headers.get("host") ?? new URL(request.url).host;
  const loopback = process.env.NODE_ENV === "development" && isLoopback(host);
  const local =
    loopback &&
    !process.env.NEXT_PUBLIC_SUPABASE_URL &&
    !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY &&
    !process.env.SUPABASE_SECRET_KEY;
  // Browser smoke tests may only use the isolated development store.
  if (request.headers.get("x-local-test") === "1" && !local) {
    return reject(403, "Local tests require local storage.");
  }
  if (!loopback && !origin.startsWith("https://")) return unavailable();
  const siteOrigin = loopback ? "http://" + host : origin;
  const sender = request.headers.get("origin");
  if ((sender && sender !== siteOrigin) || request.headers.get("sec-fetch-site") === "cross-site") {
    return reject(403, "Please submit from the website.");
  }
  if (!/^application\/json(?:;|$)/i.test(request.headers.get("content-type") || "")) {
    return reject(415, "Expected a JSON request.");
  }
  let body: unknown;
  try {
    body = await readSubmission(request);
  } catch (error) {
    return error instanceof BodyTooLarge
      ? reject(413, "Request too large.")
      : reject(400, "Unable to read your request.");
  }
  const schema = table === "leads" ? leadSchema : callbackSchema;
  const parsed = schema.safeParse(body);
  if (!parsed.success) return reject(400, "Please check your details and consent before submitting.");
  const input = parsed.data;

  if (local) {
    if (!developmentLimiter("loopback")) return limited();
    await storeLocal(table, intakeRecord(input, siteOrigin, defaultAssumptions));
    return Response.json({ ok: true, local: true }, { status: 201, headers });
  }

  const db = createIntakeClient();
  const { RATE_LIMIT_SECRET: salt, TURNSTILE_SECRET_KEY: turnstile } = process.env;
  if (
    !db ||
    !isConfigured() ||
    !salt ||
    salt.length < 32 ||
    !turnstile ||
    !process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY
  ) {
    console.error("Incomplete intake configuration");
    return unavailable();
  }
  const trustedHeader = process.env.VERCEL === "1" ? "x-vercel-forwarded-for" : process.env.TRUSTED_IP_HEADER;
  const ip = loopback ? "127.0.0.1" : clientIP(request.headers, trustedHeader);
  if (!ip) {
    console.error("Trusted visitor IP unavailable");
    return unavailable();
  }
  const limit = await db.rpc("check_intake_limit", { bucket_key: rateKey(ip, salt) });
  if (limit.error || typeof limit.data !== "boolean") return unavailable();
  if (!limit.data) return limited();
  if (!(await verifyChallenge(input.turnstileToken || "", turnstile, new URL(siteOrigin).hostname))) {
    return reject(403, "Please complete verification again.");
  }
  const settings = "quote" in input && input.quote ? await getSettings() : null;
  const row = intakeRecord(input, siteOrigin, settings?.calculator ?? defaultAssumptions);
  const { error } = await db.from(table).insert(row);
  if (error) {
    console.error("Could not save enquiry", error.code);
    return unavailable();
  }
  after(async () => {
    try {
      await notify(db, row.id, input, siteOrigin);
    } catch {
      console.error("Notification job did not complete", row.id);
    }
  });
  return Response.json({ ok: true, local: false }, { status: 201, headers });
}

export async function submit(request: Request, table: Table) {
  try {
    return await intake(request, table);
  } catch {
    console.error("Intake service unavailable");
    return unavailable();
  }
}
