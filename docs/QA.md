# Verification and release checks

Local review on 15 December 2026. Use the [run and verification commands](../README.md#verify) to reproduce the checks. The public tests use the production build on loopback. The development submission tests use synthetic details with providers unset. Repeat these checks in staging to verify real account permissions, domain configuration, notifications and attribution.

## Automated checks

| Check | Result | What was tested |
| --- | --- | --- |
| Build and code quality | Passed | Next.js production build, TypeScript and ESLint |
| Application and SQL | 30 passed | Vercel and local URL selection, calculator limits, units, prices, payback ranges, attribution, analytics consent, validation, challenge responses, server recomputation, CSV safety and article sanitisation |
| Database permissions | Passed in PGlite | Migration and repeatable seed, grants, row-level policies, anonymous access, staff roles, pending second factor, history, audit events and seven private drafts. Attempt six was blocked and the allowance recovered after expiry. |
| Local consultation and callback | Passed | Mobile validation and draft restoration, estimate handoff, consent, server acceptance and saved test records. Test records were removed. |
| Layout and accessibility | Passed automated checks | Desktop homepage and all 11 enabled public routes plus the admin setup page at 360 × 800. No horizontal overflow or axe violations in the tested WCAG A and AA rule sets. |
| Navigation and discovery | Passed | Titles, single H1, canonical paths, descriptions, JSON-LD parsing, sitemap links, internal fragments, admin noindex, custom 404 status and eleven 1200 × 630 PNG social cards |
| Visual interaction | Passed | Time of day, hotspots, keyboard navigation, menu dismissal, 3D house rotation, panel zoom and rotation, toolbar clearance, roof comparison, reduced motion and WebGL fallback |
| JavaScript disabled | Passed for readable content | Headline, hero image, FAQ and consultation link. Forms, calculation and staff tools require JavaScript. |

The database tests use local representations of Supabase Auth and Storage. Separate browser checks with simulated providers covered sign-in, sign-out, sales restrictions, editing a lead, exporting a CSV with an audit record, saving a draft with an image, updating calculator settings and beginning authenticator setup. A delayed challenge script also produced separate consultation and callback widgets on a restored final step. No real messages were sent.

## Mobile performance

Lighthouse 13.8.0 tested the local production homepage without third-party integrations. Scores exceeded the requested minimum of 90 in all four categories.

| Performance | Accessibility | Best practices | SEO |
| ---: | ---: | ---: | ---: |
| 99 | 100 | 100 | 100 |

| First contentful paint | Largest contentful paint | Speed index | Total blocking time | Cumulative layout shift |
| ---: | ---: | ---: | ---: | ---: |
| 0.9 s | 1.8 s | 1.7 s | 100 ms | 0 |

**Interaction timing needs field verification.** [The interaction test](../scripts/interaction.mjs) exercised eight touch interactions at 360 × 800 with fourfold CPU throttling and WebGL disabled. The slowest event measured 152 ms in one run and 208 ms in the next. Opening the solar panel hotspot accounted for the second peak. The test also verifies that selecting Day keeps the hero in view and that the comparison loads the smaller AVIF files. Event samples and total blocking time cannot establish real-user Interaction to Next Paint (INP). The under-200 ms target remains unconfirmed.

Run Lighthouse on the homepage in headless Edge without unrelated CPU-intensive work. The report files are `qa-output/lighthouse.html`, `qa-output/lighthouse.json` and `qa-output/audit.json`. The last file contains route checks. Test data, screenshots and reports are excluded from the source archive.

## Before opening to customers

- [ ] Resolve the [business and legal inputs](PLACEHOLDERS.md). Check every verified service and location, public contact, project, review, policy, subsidy link and price. Review the articles with a named expert. Re-run the route checks after publication.
- [ ] Complete [Supabase and intake setup](BACKEND.md) in a private staging project. Test accepted, expired and rejected challenges, invalid requests, the sixth request in 15 minutes, database unavailability and a successful retry. Match the stored estimate, consent, source and timestamps to the test submission.
- [ ] Run the [staff checks](ADMIN.md) with each real role, sign-out, MFA and a denied session. Confirm that storage permissions, image processing, publishing, withdrawal and downloads behave correctly from a separate browser.
- [ ] Use approved test recipients. Verify business and customer email receipts, callback notification and optional WhatsApp delivery. Check failed or missing attempts against the provider log. Arrange manual follow-up because delivery has no automatic retries.
- [ ] Check phone, WhatsApp, map and privacy links on physical phones. Verify GA4 opt-in, refusal and withdrawal, then check the [six conversion events](LOCAL-SEO.md) with test data. Confirm private form fields stay out of analytics.
- [ ] Review on iOS Safari and mid-range Android, with and without motion or WebGL. Test the on-screen keyboard, 200% zoom, visible focus and reading order, form errors, touch controls, consent and dialogs with keyboard and screen readers. Automated scans alone cannot establish WCAG 2.2 AA conformance.
- [ ] Re-run performance tests on the intended HTTPS host with the configured integrations. Verify the canonical host, crawl rules, social previews and sitemap. Monitor mobile field results at the 75th percentile against the project targets of LCP under 2.5 seconds, INP under 200 ms and CLS below 0.1.
