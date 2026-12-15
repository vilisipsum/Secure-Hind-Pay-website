import Link from "next/link";
import Image from "next/image";
import {
  ArrowUpRight,
  Calculator,
  ChevronRight,
  ContactRound,
  FilePenLine,
  Images,
  LayoutDashboard,
  LogOut,
  MessagesSquare,
  PanelsTopLeft,
  PhoneCall,
  ScrollText,
  Settings2,
  ShieldCheck,
} from "lucide-react";
import { brand } from "@/config/site";
import { access, type Database, type Session } from "@/lib/admin/access";
import { adminURL, formatTime, pageNumber, param, type Params } from "@/lib/admin/model";
import { signIn, signOut } from "./auth-actions";
import { EnrolForm, SaveForm, VerifyForm } from "./controls";
import { InboxView } from "./inbox";
import { Pager } from "./list-tools";
import { Publications } from "./publications";
import { Settings } from "./settings";

const navigation = [
  { id: "overview", title: "Overview", icon: LayoutDashboard },
  { id: "leads", title: "Leads", icon: ContactRound },
  { id: "callback_requests", title: "Callbacks", icon: PhoneCall },
  { id: "posts", title: "Blog", icon: FilePenLine },
  { id: "projects", title: "Projects", icon: Images },
  { id: "testimonials", title: "Testimonials", icon: MessagesSquare },
  { id: "pages", title: "Pages and SEO", icon: PanelsTopLeft },
  { id: "settings", title: "Business settings", icon: Settings2 },
  { id: "calculator", title: "Calculator", icon: Calculator },
  { id: "audit", title: "Audit log", icon: ScrollText },
  { id: "security", title: "Account security", icon: ShieldCheck },
] as const;
type Tab = (typeof navigation)[number]["id"];

function Brand() {
  return (
    <div className="ad-brand">
      <Image src="/icon.svg" alt="" width={40} height={40} unoptimized />
      {brand}
    </div>
  );
}

function SignOut() {
  return (
    <form action={signOut}>
      <button className="ad-logout">
        <LogOut size={17} />
        Sign out
      </button>
    </form>
  );
}

function AuthView({ session }: { session: Exclude<Awaited<ReturnType<typeof access>>, Session> }) {
  return (
    <main className="ad-login">
      <section className="ad-box">
        <Brand />
        <h1>{session.state === "mfa" ? "Verify your identity" : "Staff sign-in"}</h1>
        {session.state === "setup" && (
          <p>
            Sign-in is offline. A site administrator needs to connect Supabase and assign staff roles before
            the workspace can open.
          </p>
        )}
        {session.state === "denied" && (
          <p>Your account has no staff role. Contact your site administrator for access.</p>
        )}
        {session.state === "unavailable" && <p>Staff access could not be verified. Try again later.</p>}
        {session.state === "login" && (
          <SaveForm action={signIn} label="Sign in">
            <label>
              Work email
              <input type="email" name="email" autoComplete="username" maxLength={254} required />
            </label>
            <label>
              Password
              <input
                name="password"
                type="password"
                autoComplete="current-password"
                maxLength={1024}
                required
              />
            </label>
          </SaveForm>
        )}
        {session.state === "mfa" && <VerifyForm factors={session.factors} />}
        <div className="ad-actions">
          <Link href="/">Return to website</Link>
          {session.state !== "setup" && session.state !== "login" && <SignOut />}
        </div>
      </section>
    </main>
  );
}

async function Overview({ db, role }: Session) {
  const { data, error } = await db.rpc("lead_metrics");
  if (error || !data) throw new Error("Could not load the overview.");
  const stats = [
    ["Total leads", data.total],
    ["New", data.new],
    ["Converted", data.converted],
    ["Conversion rate", (data.total ? (100 * data.converted) / data.total : 0).toFixed(1) + "%"],
  ];
  return (
    <>
      <dl className="ad-stats">
        {stats.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <p className="ad-hint">All-time consultation leads. Callback requests are counted separately.</p>
      {role !== "sales" && (
        <section className="ad-box">
          <h2>Quick access</h2>
          {navigation
            .filter((entry) => ["leads", "callback_requests", "posts", "projects"].includes(entry.id))
            .map((entry) => (
              <Link className="ad-shortcut" key={entry.id} href={adminURL(entry.id)}>
                <entry.icon size={20} />
                <span>{entry.title}</span>
                <ChevronRight size={18} />
              </Link>
            ))}
        </section>
      )}
    </>
  );
}

async function Audit({ db, page }: { db: Database; page: number }) {
  const size = 30;
  const { data, count, error } = await db
    .from("audit_log")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false })
    .order("id")
    .range((page - 1) * size, page * size - 1);
  if (error) throw new Error("Could not load audit log.");
  return (
    <section className="ad-box">
      <h2>Edits and exports</h2>
      {!data.length && <p>No entries here yet.</p>}
      {data.map((event) => (
        <div key={event.id} className="ad-log">
          <strong>
            {event.action} · {event.entity}
          </strong>
          <small>
            {formatTime(event.created_at)} IST · {event.actor_id || "System"}
          </small>
          {event.record_id && <p>Record · {event.record_id}</p>}
          {event.details?.fields?.length > 0 && <p>Fields · {event.details.fields.join(", ")}</p>}
          {event.action === "export" && <p>{event.details?.count} rows</p>}
        </div>
      ))}
      <Pager tab="audit" count={count ?? 0} page={page} size={size} />
    </section>
  );
}

function Content({ session, tab, params }: { session: Session; tab: Tab; params: Params }) {
  const { db, factors } = session;
  switch (tab) {
    case "leads":
    case "callback_requests":
      return <InboxView session={session} table={tab} id={param(params, "id")} />;
    case "posts":
    case "testimonials":
    case "projects":
      return <Publications db={db} table={tab} params={params} />;
    case "pages":
    case "calculator":
    case "settings":
      return <Settings db={db} tab={tab} path={param(params, "path")} />;
    case "audit":
      return <Audit db={db} page={pageNumber(params)} />;
    case "security":
      return (
        <section className="ad-box">
          <h2>Two-step verification</h2>
          {factors.length ? (
            <p>Authenticator enabled. Contact the site administrator if you need to replace your device.</p>
          ) : (
            <>
              <p>Add an authenticator app to confirm your identity every time you sign in.</p>
              <EnrolForm />
            </>
          )}
        </section>
      );
    default:
      return <Overview {...session} />;
  }
}

export default async function AdminPage({ searchParams }: { searchParams: Promise<Params> }) {
  const [session, params] = await Promise.all([access(), searchParams]);
  if (session.state !== "ready") return <AuthView session={session} />;
  const visible = navigation.filter(({ id }) => {
    if (session.role === "sales") return id === "overview" || id === "security";
    return id !== "audit" || session.role === "admin";
  });
  const tab = visible.find((entry) => entry.id === param(params, "tab")) ?? navigation[0];
  return (
    <div className="ad-shell">
      <a className="ad-skip" href="#workspace">
        Skip to workspace
      </a>
      <aside>
        <Brand />
        <nav aria-label="Staff workspace">
          {visible.map((entry) => (
            <Link
              key={entry.id}
              href={adminURL(entry.id)}
              aria-current={entry.id === tab.id ? "page" : undefined}
            >
              <entry.icon size={18} aria-hidden="true" />
              {entry.title}
            </Link>
          ))}
        </nav>
        <Link href="/" className="ad-visit">
          Visit website
          <ArrowUpRight size={16} />
        </Link>
      </aside>
      <main id="workspace" key={tab.id}>
        <header>
          <div>
            <p className="ad-hint">
              {session.email} · {session.role}
            </p>
            <h1>{tab.title}</h1>
          </div>
          <SignOut />
        </header>
        <Content session={session} tab={tab.id} params={params} />
      </main>
    </div>
  );
}
