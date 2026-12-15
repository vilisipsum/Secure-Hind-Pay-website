import "server-only";
import { createClient } from "@/lib/supabase/server";
import { roles, type Role } from "./model";

export type Database = NonNullable<Awaited<ReturnType<typeof createClient>>>;
export type Session = {
  state: "ready";
  db: Database;
  role: Role;
  email: string;
  factors: { id: string; name: string }[];
};
type Access =
  | Session
  | { state: "setup" | "login" | "denied" | "unavailable" }
  | { state: "mfa"; factors: Session["factors"] };

export async function access(): Promise<Access> {
  const db = await createClient();
  if (!db) return { state: "setup" };
  const {
    data: { user },
    error,
  } = await db.auth.getUser();
  if (error || !user) return { state: "login" };
  const { data, error: roleError } = await db.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (roleError) return { state: "unavailable" };
  const role = roles.safeParse(data?.role);
  if (!role.success) return { state: "denied" };
  const verified = (user.factors ?? []).filter((f) => f.status === "verified");
  const factors = verified
    .filter((f) => f.factor_type === "totp")
    .map((f) => ({ id: f.id, name: f.friendly_name || "Authenticator app" }));
  if (verified.length) {
    const { data: aal, error: aalError } = await db.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aalError || !aal) return { state: "unavailable" };
    if (aal.currentLevel !== "aal2") return { state: "mfa", factors };
  }
  return { state: "ready", db, role: role.data, email: user.email ?? "", factors };
}

export class AdminError extends Error {}

/** Called afresh by each mutation, independent of any layout or page guard. */
export async function requireEditor() {
  const session = await access();
  if (session.state !== "ready" || session.role === "sales") {
    throw new AdminError("This action requires an active administrator or editor session.");
  }
  return session.db;
}
