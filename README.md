# Secure Hind Pay

A Next.js 16 website for Indian rooftop solar enquiries. Visitors can compare a roof with and without panels, change the lighting, explore the 3D models, estimate a system and send their inputs with a consultation request. Staff use Supabase Auth at `/admin` to manage enquiries and published content.

**Current status** — Ready for review and Vercel import. Production intake requires a configured Supabase project and Turnstile. The signboard, verified contacts, prices, service areas, customer evidence and approved policies were absent from the supplied material. Resolve the [launch register](docs/PLACEHOLDERS.md) before inviting customers.

## Import on Vercel

1. Open [New Project](https://vercel.com/new) and import the existing GitHub repository `vilisipsum/Secure-Hind-Pay-website`. Use branch `main`, the repository root and the Next.js preset.
2. Keep the default output directory. [vercel.json](vercel.json) runs `npm ci` and `npm run build`. [package.json](package.json) selects [Node.js 24.x](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions). Leave Vercel’s [system environment variables](https://vercel.com/docs/environment-variables/system-environment-variables) enabled.
3. For a visual review, leave provider variables unset and restrict access to the review deployment. The public pages build without credentials. The dashboard displays setup instructions and hosted forms reject submissions until intake is configured. No enquiry is written to the deployment filesystem.
4. For a working lead system, follow [Configure and deploy](#configure-and-deploy) below. Apply the Supabase migration **before** setting its keys. Use separate Preview and Production values in Vercel and redeploy after changing them. Keep all private keys out of this public repository.

## Run locally

Use Node.js 24 and npm. Start in the directory containing `package.json`.

```sh
npm ci
npm run dev -- --hostname 127.0.0.1 --port 3000
```

Open [the homepage](http://127.0.0.1:3000/), [calculator](http://127.0.0.1:3000/solar-savings-calculator), [contact form](http://127.0.0.1:3000/contact) or [staff workspace](http://127.0.0.1:3000/admin).

With no provider configuration, loopback development saves test submissions as private JSON files under `.local-data/leads/` and `.local-data/callback_requests/`. Use synthetic data only. The success message explicitly says the request was saved locally. A development capture sends no notification and does not populate Supabase. Admin access remains unavailable until configured. Browser JavaScript is required for calculations, forms and staff tools. The public copy, links, FAQs and imagery are server rendered and usable without WebGL.

## Configure and deploy

1. **Provision Supabase.** Use a separate staging project first. In the SQL editor run [the migration](supabase/migrations/202612140001_secure_hind_pay.sql) once, then [the seed](supabase/seed.sql). The seed can be repeated safely and leaves seven outlines private. Create a staff account in Auth, disable public registration and insert its UUID and role as described in [database setup](docs/BACKEND.md). Verify sign-in and enrol an authenticator using [the staff guide](docs/ADMIN.md).
2. **Set the environment.** For local configuration, copy [.env.example](.env.example) to `.env.local` and fill in values there. In PowerShell use `Copy-Item -LiteralPath .env.example -Destination .env.local` only if that destination is new. Use the deployment provider’s environment settings for hosted secrets. Keep private values out of Git, site settings and all `NEXT_PUBLIC_*` variables. Use the corresponding [Supabase project keys](https://supabase.com/docs/guides/api/api-keys) in each environment.
3. **Configure intake.** Allow the exact site hostname on the Turnstile widget. Use a different random rate-limit secret in each environment. Verify the sender in Resend and use controlled test recipients in staging. Leave automated WhatsApp off until consent and a template have been approved. The public WhatsApp number is managed separately in Business settings.
4. **Prepare releases.** Run the checks below. Import the project root into [Vercel as a Next.js app](https://vercel.com/docs/frameworks/full-stack/nextjs). Use Node 24, `npm ci`, `npm run build` and the default Next.js output. The site needs server routes, server actions, image processing and dynamic metadata. Configure [Preview and Production environment variables](https://vercel.com/docs/environment-variables) separately. Give staging a stable HTTPS hostname with access protection. Rebuild after changing public variables or source configuration.
5. **Verify staging.** Use the canonical HTTPS origin as `NEXT_PUBLIC_SITE_URL`, with no path. Redirect alternate hosts there. Match this origin in Supabase Auth and the Turnstile site list. Trigger a test consultation and callback, check their records, consent, rate limit and email delivery. Confirm staff permissions and publishing from a signed-out browser. The API checks the sending origin against this configuration.
6. **Release.** Approve the copy and policies, complete the [placeholder register](docs/PLACEHOLDERS.md) and repeat the [QA checklist](docs/QA.md) with the production configuration. Attach the verified domain, release the reviewed build, check canonicals, `/robots.txt` and `/sitemap.xml`, then follow the [30-day local launch plan](docs/LOCAL-SEO.md). If a release fails, restore the prior deployment, preserve new submissions and assess database compatibility before any schema changes.

### Environment keys

| Purpose | Variables and handling |
| --- | --- |
| Origin and search | `NEXT_PUBLIC_SITE_URL` overrides automatic URLs. Set it separately for a custom production domain or stable staging alias. When blank, production uses `VERCEL_PROJECT_PRODUCTION_URL`, previews use `VERCEL_URL` and local runs default to localhost. `GOOGLE_SITE_VERIFICATION` is the optional Search Console verification content. |
| Database and staff | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and server-only `SUPABASE_SECRET_KEY`. The ingestion secret is used for server routes. Customer-facing reads use the anonymous client and staff use their own session. |
| Anti-spam | `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`, `RATE_LIMIT_SECRET` with at least 32 random bytes. Vercel supplies the IP header. Other hosts need a trusted proxy and `TRUSTED_IP_HEADER`. |
| Email | `RESEND_API_KEY`, `RESEND_FROM`, `LEAD_NOTIFICATION_EMAIL`. A consultation triggers business and customer email. A callback triggers business email only. Check for failed or missing attempts in the inbox. |
| WhatsApp confirmation | `WHATSAPP_CONFIRMATION_ENABLED=false` by default. If enabled, supply `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_ID`, `WHATSAPP_API_VERSION`, `WHATSAPP_TEMPLATE` and `WHATSAPP_LANGUAGE`. |
| Optional analytics | `NEXT_PUBLIC_GA_ID` enables consent choices. GA4 loads after opt-in. Disable duplicate automatic form interactions and browser-history page views in the GA4 stream. Test the six events in [the tracking checklist](docs/LOCAL-SEO.md). |

Production returns an error when verification, the IP limiter or persistence is unavailable. The database record is authoritative. Email and WhatsApp run after insertion and failures need manual follow-up. Check both the inbox and provider logs. A successful save alone cannot prove delivery.

## Verify

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm run start -- --hostname 127.0.0.1 --port 3001
```

Run the browser checks in a separate PowerShell session. The scripts use installed Edge on Windows. Set `CHROME_PATH` to a local Chromium or Chrome executable on another system.

```powershell
$env:PORT = '3001'
npm run qa
npm run qa:mobile
node scripts/interaction.mjs
```

Run `npm run qa:lead` separately with the unconfigured development server on port 3000. It submits uniquely tagged local fixtures and removes only its own records. It refuses configured providers. See [QA results](docs/QA.md) for coverage and remaining checks. Browser output goes into the ignored `qa-output/` directory.

## Project layout

| Path | Responsibility |
| --- | --- |
| `app/(public)/` | Homepage and public page router, including published articles, enabled services, locations and legal pages |
| `app/admin/`, `lib/admin/`, `proxy.ts` | Staff sessions, actions, inbox, KPI cards, role checks, history, CSV, content, media, settings and audit log |
| `app/api/`, `lib/leads/`, `lib/supabase/` | Validated lead and callback handlers, attribution, IP controls, notification delivery and database clients |
| `app/social/`, `app/robots.ts`, `app/sitemap.ts`, `lib/seo.tsx` | Generated social cards, discovery and structured data |
| `components/solar/`, `public/images/` | Lazy React Three Fiber scenes, procedural house and panel, roof comparison and static posters. See [artwork and prompts](docs/ARTWORK.md). |
| `components/conversion/` | Calculator, four-step form, session drafts, callback, consent, analytics and contact widgets |
| `config/` | [Service switches](config/services.config.ts), [site defaults and locations](config/site.ts), [calculator assumptions and formulas](config/calculator.ts) |
| `supabase/`, `tests/`, `scripts/`, `docs/` | Migration, draft seed, database and application tests, browser checks and operating guides |

## Release decisions by phase

| Phase | Delivered | Inactive, simulated or pending | Owner input |
| --- | --- | --- | --- |
| 1 · Foundation | TypeScript, Tailwind, responsive navigation, footer, fonts, colour tokens and central configuration | Provisional mark, original supporting sentence | Signboard or approved logo and copy |
| 2 · Intake | Shared Zod contracts, server routes, consent evidence, attribution, RLS, rate limits, challenge and notification code | Local capture only without providers. Database roles exercised in PGlite. | Supabase, Turnstile, verified Resend sender and recipient, optional WhatsApp credentials |
| 3 · Conversion | Calculator, area conversion, results handoff, callback, sticky actions and consent-based GA4 | Pricing and payback require approved rates. Contact fallback replaces missing numbers. | Low and high ₹/kW rates, generation and area assumptions, contacts, optional GA4 ID |
| 4 · Public content | About, services, process, FAQ, glossary, projects, blog, contact, legal drafts, metadata, sitemap and schema | Optional services, city pages, map, trust figures and reviews remain conditional. Legal review outstanding. | Service scope, locations, public address, proof, registration, retention and approved policies |
| 5 · Visual experience | Day, sunset and night illustrations, orbitable 3D house, moving light and energy, comparison and panel viewer | Mobile starts with a lightweight poster. Unconfirmed hardware labels remain off. | Approval of imagery and verified equipment details |
| 6 · Admin | Authenticated role-based workspace, MFA support, notes, status, audit, CSV, publishing and editors | Admin integration checked with local test doubles. Draft topics proposed because the list was absent. | Staff UUIDs and roles, author bylines, project images, customer permissions and publication approval |
| 7 · QA and release | Reproducible local checks, accessibility results, Lighthouse report and deployment guide | Hosted tests, field metrics, real delivery and public deployment outstanding | Domain, provider setup, staging sign-off and launch approval |

## Placeholder inventory

The [full register](docs/PLACEHOLDERS.md) maps each marker to its location and resolution. Hidden proof, service flags and disabled integrations are tracked there too.

- Contact and coverage — `[EDIT: phone]`, `[EDIT: WhatsApp]`, `[EDIT: email]`, `[EDIT: address]`, `[EDIT: GST or registration]`, `[EDIT: verified service areas]`
- Pricing and content — `[EDIT: business pricing]`, `[EDIT: verified project photos and details]`, `[EDIT: author]`
- Policies — `[EDIT: effective date]`, `[EDIT: confirmed processors, regions and data transfers]`, `[EDIT: retention period]`, `[EDIT: privacy email]`, `[EDIT: grievance contact and response timeline]`, `[EDIT: legal entity, applicable jurisdiction and dispute process]`

Calculator results use the lower of the roof-based and consumption-based capacities. Generation credited against the bill cannot exceed actual consumption or the bill value. Price and simple payback ranges use approved low and high unit costs. Figures are indicative estimates, not a quotation or guarantee. Tariff slabs, fixed charges, export compensation, financing and subsidies are outside this model.
