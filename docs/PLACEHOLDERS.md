# Secure Hind Pay launch register

The owner supplied the trading name, rooftop solar category, Indian market, colour palette, headline and consultation calls to action. No signboard image, contact details, local coverage, pricing, staff bylines or customer records accompanied the brief. Keep the site in preview while the public pages still contain unresolved markers. Never substitute sample evidence.

## Where to make changes

Use an **admin** or **editor** account at `/admin` after [Supabase setup](BACKEND.md). **Business settings** below refers to the **Public business details** form. Saved public settings override defaults from [site.ts](../config/site.ts) and [calculator.ts](../config/calculator.ts). Keep staff addresses, secrets and customer records out of these public settings. Source changes require a rebuild.

## All 15 distinct markers

| Marker | Where it appears | What resolves it |
| --- | --- | --- |
| `[EDIT: phone]` | Contact details on `/contact` | In **Business settings**, set **Phone** to a verified ten-digit Indian number without +91. Test the call action from a phone. |
| `[EDIT: WhatsApp]` | Contact details on `/contact` | Set **WhatsApp** to the ten-digit business mobile number without +91. Check the recipient and prefilled message. The floating button otherwise leads to the contact page. Automated WhatsApp confirmations require separate credentials. |
| `[EDIT: email]` | Contact details on `/contact` | Set **Enquiry email** to a monitored public mailbox. Configure the private notification address separately in `LEAD_NOTIFICATION_EMAIL`. |
| `[EDIT: address]` | Contact details and both legal pages | Set **Full public address** only for a verified, publishable location. Check the Google Maps pin on `/contact`. A saved address and phone enable LocalBusiness markup. For a business without a publishable location, keep this field blank, remove the address line from the contact template and agree on alternative legal wording with counsel. |
| `[EDIT: GST or registration]` | Business information on `/about` | Enter the verified **GST or registration number**. Check the displayed identifier type against the registration document. If no number applies, remove the optional entry from the About template after confirmation. |
| `[EDIT: verified service areas]` | Service coverage on About, Contact and solution pages | Add only genuinely served locations to `locations` in [site.ts](../config/site.ts). See the city requirements below. |
| `[EDIT: business pricing]` | Assumptions and cost results on the homepage and `/solar-savings-calculator` | In **Calculator**, supply an approved low and high price in ₹ per kW. Both must be positive and ordered. Until approved, keep both empty. Cost stays marked and simple payback displays “Needs pricing”. |
| `[EDIT: verified project photos and details]` | Empty gallery on `/projects` | In **Projects**, publish at least one documented installation with a permitted photo, accurate title, category, description and alt text. Omit unverified location and capacity. The homepage gallery appears after the first publication. |
| `[EDIT: author]` | All seven private outlines in [seed.sql](../supabase/seed.sql) | In **Blog**, supply each real author, finish the article and complete expert review. Keep the matching test fixture in `tests/backend-rls.test.ts` unchanged. |
| `[EDIT: effective date]` | Privacy Policy and Terms | In [Legal.tsx](../components/Legal.tsx), insert the effective date approved for each document. |
| `[EDIT: confirmed processors, regions and data transfers]` | Privacy Policy | In `Legal.tsx`, identify the actual providers, processing locations, purposes and transfers. Remove unused providers and obtain legal approval. |
| `[EDIT: retention period]` | Privacy Policy | In **Business settings**, enter the approved period and scope under **Approved data retention policy**. Read it in the surrounding sentence. Separately implement deletion for records, backups, audit history and exported copies. |
| `[EDIT: privacy email]` | Privacy Policy | Set **Privacy email** and test the mailbox. The public enquiry email is the fallback, so verify that it can handle privacy requests even if the marker has disappeared. |
| `[EDIT: grievance contact and response timeline]` | Privacy Policy | In `Legal.tsx`, supply the responsible contact, process and lawyer-approved response schedule. |
| `[EDIT: legal entity, applicable jurisdiction and dispute process]` | Terms | In `Legal.tsx`, add the registered contracting party, jurisdiction and approved complaint and dispute procedure. |

The legal pages are drafts marked “not legal advice – review before publishing”. Have counsel review the final copy, data flows, contact process and consent wording before removing the draft notice. If the consent wording or purpose changes, update `CONSENT_TEXT` and increment `CONSENT_VERSION` in [schema.ts](../lib/leads/schema.ts).

## Decisions and sections awaiting evidence

| Area | Current behaviour and approval needed |
| --- | --- |
| Brand and artwork | The provisional sun-and-panel mark in [Logo.tsx](../components/Logo.tsx) and [icon.svg](../app/icon.svg) uses the brief’s palette. Obtain the signboard or approved logo before treating the mark as final. The house, panels, day and night views and before/after comparison illustrate a fictional property. Keep them out of the project gallery. See [artwork provenance](ARTWORK.md). |
| Sales copy | The supporting sentence in [Hero.tsx](../components/solar/Hero.tsx) was drafted for this build. Approve it along with the offer of a free consultation, callback options, contact hours, process description and scope. The five steps describe typical planning and installation. They promise no completion time. |
| Services | Only rooftop solar is enabled. In [services.config.ts](../config/services.config.ts), approve the description and detail before switching any of `residential`, `commercial`, `on-grid`, `off-grid` or `hybrid` to `enabled: true`. The rooftop entry supplies the main `/solar-solutions` page. The comparison table and property-type choices are educational and intake tools. They do not establish availability. |
| Cities | For each served city provide `city`, a unique lowercase hyphenated `slug`, original `description`, local `discom`, its verified HTTPS `officialUrl` and useful city-specific `planning` guidance. Check the generated `/solar-installation-{slug}` page, coverage links and sitemap. No city pages ship by default. |
| Trust and equipment | Leave `proof` in `site.ts` empty until each `label` and `value` has dated support. Withhold claims about years in business, installations, customers, partnerships, badges, certifications, empanelment, equipment brands, inverter models, warranties and achieved savings. Add confirmed details only within their documented scope, for example through **Pages and SEO**. |
| Panel labels | `panelLabels` in `site.ts` starts empty. Include only verified names from `Cell`, `Frame`, `Glass` and `Junction box`. Check label positions against the model, including the back. The home illustration explains general solar operation. |
| Calculation assumptions | Review the supplied defaults of 120 kWh per kW per month and 100 sq ft per kW with a local technical reviewer. The dashboard edits one site-wide set. Test both units and the quote handoff after any change. Retain the “indicative estimates, not a quotation or guarantee” disclaimer. |
| Subsidy | Edit **Business settings → Subsidy guidance** after checking the [official PM Surya Ghar portal](https://pmsuryaghar.gov.in/). Keep “verify current eligibility” and the official source visible. No subsidy amount, approval or vendor status is assumed. |
| Testimonials and reviews | The homepage omits testimonials until authorised customer statements are published in **Testimonials**. Verify attribution, permission and the exact wording. Enter the genuine HTTPS **Google review link** in **Business settings** for the link on Projects. See the [review script](LOCAL-SEO.md). |
| Blog and SEO | Seven proposed topics were selected because the brief did not include a topic list. Drafts share an illustrative featured image. Verify the title, summary, byline, image rights, alt text, internal links, FAQ, sources and SEO fields per article. Remove “DRAFT – needs expert review” only after review. First publication sets the public date and enables article markup. Inspect each published URL. |

## Release check

1. Open the public site signed out. Check both legal pages, every enabled service, contact details, project listings, calculator assumptions and calculated results. Verify conditional sections with real evidence or leave unsupported claims hidden.
2. Inspect the rendered page and metadata for unfinished markers, including CMS content. The source retains fallback strings for missing values, so a source search alone cannot confirm launch readiness.
3. Complete [backend configuration](BACKEND.md), [staff checks](ADMIN.md) and the [local launch checklist](LOCAL-SEO.md). Keep provider keys and notification recipients in environment settings. Confirm the public domain, review URL, Search Console verification and optional consent-based analytics separately.
