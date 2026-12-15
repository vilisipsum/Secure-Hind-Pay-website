# Lead intake and database operations

## Development

`npm run dev -- --hostname 127.0.0.1` works with all Supabase variables unset. Use synthetic inputs. A valid submission writes a JSON file under `.local-data/leads` or `.local-data/callback_requests` and returns `{ "ok": true, "local": true }`. This directory is ignored by Git. Keep it outside deployments and delete test data after QA. Development captures do not enter the dashboard, send messages or contact Turnstile unless you separately configure integrations. The app never silently falls back to local storage in production or when Supabase values are partly configured. Admin authentication always requires Supabase.

The endpoints accept JSON POST requests at `/api/leads` and `/api/callback`. The shared Zod contracts live in `lib/leads/schema.ts`. Consent must be true. Bump `CONSENT_VERSION` whenever the text or purpose changes. The server sets consent time and text, discards unexpected fields, strips URL query and fragment data, and recomputes valid attached quotes using current calculator settings. A changed bill or usage invalidates the attached estimate. Responses never return submitted contact details. Browser smoke tests may set `x-local-test: 1` to prohibit remote submissions.

## Supabase provisioning

1. Create a separate project for each environment, choose an appropriate region and restrict dashboard access. Use a fresh database. The migration creates tables, storage policies and a public bucket.
2. Run [the migration](../supabase/migrations/202612140001_secure_hind_pay.sql) once in Supabase SQL Editor as the project owner. Keep `private` out of the Data API exposed schemas. Then run [seed.sql](../supabase/seed.sql) to add seven private outlines. Repeating the seed preserves existing edits.
3. Disable public registrations in Auth settings. Set the production Site URL and restrict redirects. Enable the email/password provider and TOTP factors. Create a staff user through Auth and use that account’s actual UUID in the following SQL.

```sql
insert into public.profiles(id, role)
values ('<UUID from Auth>'::uuid, 'admin')
on conflict (id) do update set role = excluded.role;
```

4. Repeat for named staff with the least access needed. Roles come only from the profiles table. Remove a staff member's profile and revoke their Auth sessions when access ends. Enrol an authenticator in `/admin`. Once a factor is verified, database role gates require AAL2. A signed-in user may still read their own role to complete sign-in.
5. Set the public project URL and publishable key from Supabase, plus the separate server-only **secret key** for intake. Use platform environment settings in production. Never paste a secret into an editor field. Restart development and rebuild for changes to `NEXT_PUBLIC_*`.

| Capability | Admin | Editor | Sales |
| --- | --- | --- | --- |
| Lead KPIs | Yes | Yes | Yes |
| Read requests and event history, update status or notes, export | Yes | Yes | No |
| Manage projects, posts, testimonials, public settings and SEO | Yes | Yes | No |
| Read audit and delivery logs | Yes | No | No |

Public visitors can read published content and public settings only. Direct lead and callback inserts are excluded by grants and RLS. Staff writes run with the session's own permissions. Triggers preserve lead event snapshots, log changes and record actors. CSV exports must successfully call `record_export`. Only the owner can grant staff roles in SQL. In the public media bucket even images attached to a draft are retrievable by URL. Only upload images with documented publication rights. Review unreferenced objects in Storage after replacements and removals.

## Hosting and verification

Use [.env.example](../.env.example) as the full variable list.

- Set `NEXT_PUBLIC_SITE_URL` to the canonical HTTPS origin. Redirect alternate domains there. Allow the same hostname on your [Cloudflare Turnstile](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/) widget and set both Turnstile variables. Each submission requires a successful Siteverify response for this hostname.
- Generate a separate random server secret, for example with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`, and store it in `RATE_LIMIT_SECRET`. The two live endpoints share five attempts per IP per 15 minutes. Database buckets store HMAC digests, and expired rows are cleared on later attempts. The development limiter is in memory.
- Vercel uses its [edge-set forwarding header](https://vercel.com/docs/headers/request-headers#x-vercel-forwarded-for). On a different host, configure `TRUSTED_IP_HEADER` only after a trusted reverse proxy overwrites that header with one client IP and direct access to the origin is blocked. The live API rejects submissions when IP attribution, CAPTCHA verification or storage is unavailable.
- Verify the sender domain in [Resend](https://resend.com/docs/api-reference/emails/send-email). Set `RESEND_FROM`, `RESEND_API_KEY` and `LEAD_NOTIFICATION_EMAIL`. After persistence, the server schedules a business notification with a dashboard link and reference. A consultation also triggers a customer email. Callbacks collect no recipient email.
- Optional [WhatsApp Cloud API](https://developers.facebook.com/docs/whatsapp/cloud-api/reference/messages) confirmations apply to consultation requests. Supply the approved parameter-free template, language code, phone ID, API version in `vN.N` format and token. Enable the feature only after checking consent and testing the template. The public WhatsApp contact button has its own number in contact settings.
- Notifications run via [Next.js after](https://nextjs.org/docs/app/api-reference/functions/after). A provider failure leaves the original enquiry intact. Monitor `delivery_log` and platform errors. An accepted result means provider acceptance. Check actual delivery in the provider dashboard. This implementation has no automatic retry queue. Reconcile failed, unconfigured and missing attempts with the CRM and coordinate manual follow-up to avoid duplicate messages.

## Validation and operations

Run `npm test`. The backend suite applies the migration and seed in isolated PGlite PostgreSQL with fixtures for Supabase Auth, Storage tables and roles. It checks grants, RLS, MFA gating, events, audits, private drafts, blocked publication, rate limits, schema validation, estimate recomputation and mocked Turnstile responses.

Before launch, repeat testing in a private staging project using test recipients. Check anonymous reads, all three staff roles, authenticator sign-in, draft image uploads, publication and withdrawal, a valid enquiry and callback, consent timestamps, notification delivery, export audit records, and the sixth attempt returning 429. Repeat with an expired challenge and an unconfigured integration. These live checks require real provider accounts.

Set a reviewed retention period and privacy contact before launch. Assign a staff owner for withdrawals, access and deletion requests. Verify identity before acting. Use the project owner account for approved deletion of specific lead and callback records. Their event and delivery rows cascade. Audit entries retain IDs and changed field names rather than copies of messages or contact details. Include exported CSV files, backups and provider logs in the retention process.

For security maintenance, see the Supabase guides for [server-side sessions](https://supabase.com/docs/guides/auth/server-side/nextjs) and [row-level security](https://supabase.com/docs/guides/database/postgres/row-level-security).
