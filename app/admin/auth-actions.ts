"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { access } from "@/lib/admin/access";
import { type Feedback } from "@/lib/admin/model";
import { createClient } from "@/lib/supabase/server";

export async function signIn(form: FormData): Promise<Feedback> {
  const credentials = z
    .object({
      email: z.email().max(254),
      password: z.string().min(1).max(1024),
    })
    .safeParse(Object.fromEntries(form));
  if (!credentials.success) return { error: "Check your email address and password." };
  const db = await createClient();
  if (!db) return { error: "Sign-in is unavailable." };
  const { error } = await db.auth.signInWithPassword(credentials.data);
  if (error) return { error: "Unable to sign in. Check your credentials or try again later." };
  return { destination: "/admin" };
}

export async function signOut() {
  const db = await createClient();
  if (db) await db.auth.signOut({ scope: "local" });
  redirect("/admin");
}

export async function enrolAuthenticator(): Promise<Feedback> {
  const session = await access();
  if (session.state !== "ready" || session.factors.length) {
    return { error: "Refresh your session and try again." };
  }
  const { db } = session;
  const { data: factors, error: loadError } = await db.auth.mfa.listFactors();
  if (loadError) return { error: "Unable to load your factors." };
  // Remove incomplete setups for this user only, e.g. from a closed tab.
  for (const factor of factors.all) {
    if (factor.status === "unverified" && factor.factor_type === "totp") {
      await db.auth.mfa.unenroll({ factorId: factor.id });
    }
  }
  const { data, error } = await db.auth.mfa.enroll({
    factorType: "totp",
    friendlyName: "Secure Hind Pay",
    issuer: "Secure Hind Pay",
  });
  if (error) return { error: "Could not set up an authenticator. Check the MFA settings in Supabase." };
  return { factor: { id: data.id, qr: data.totp.qr_code, secret: data.totp.secret } };
}

export async function verifyCode(form: FormData): Promise<Feedback> {
  const input = z
    .object({ factorId: z.uuid(), code: z.string().regex(/^\d{6}$/) })
    .safeParse(Object.fromEntries(form));
  if (!input.success) return { error: "Enter a six-digit code." };
  const db = await createClient();
  if (!db) return { error: "Sign-in is unavailable." };
  const { error } = await db.auth.mfa.challengeAndVerify(input.data);
  if (error) return { error: "Could not verify this code. Wait for the next one and try again." };
  return { destination: "/admin" };
}
