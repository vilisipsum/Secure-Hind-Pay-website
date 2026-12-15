# Staff workspace

Open `/admin` over HTTPS on the deployed site. With Supabase disconnected, this route displays a setup notice. There are no built-in accounts. Local development submissions kept outside Supabase do not appear here.

## Configure access

1. Apply the migrations in [BACKEND.md](BACKEND.md). Set the Supabase project URL and publishable key from `.env.example` before building the site. Use a separate staging project for test data.
2. In Supabase Auth, enable email and password authentication, turn off public sign-ups and create a staff account. Confirm the email address and set a strong, unique password. Record the user's UUID.
3. In the Supabase SQL editor, assign a role using the staff UUID in place of `STAFF_UUID`. Only a database operator should change these assignments.

```sql
insert into public.profiles (id, role)
values ('STAFF_UUID'::uuid, 'admin')
on conflict (id) do update set role = excluded.role;
```

4. Sign in and select **Account security**. Enable [Supabase authenticator app MFA](https://supabase.com/docs/guides/auth/auth-mfa/totp) for the project before starting enrolment. Scan the QR code in a TOTP app, confirm the current six-digit code and verify the next login requires a fresh code. Keep the setup key private. For a lost device, the Supabase administrator must verify the staff member's identity, revoke existing sessions and reset the factor before re-enrolment.
5. On offboarding, remove the profile and revoke the account's sessions in Supabase. Check that the old account cannot open any private view.

| Role | Access |
| --- | --- |
| `sales` | Aggregate lead counts and conversion rate, own security settings |
| `editor` | Sales access plus personal lead and callback data, notes, exports, CMS and public site settings |
| `admin` | Editor access plus the audit log |

The [Next.js server actions](https://nextjs.org/docs/app/guides/data-security) use the signed-in staff member's Supabase session. The ingestion secret has no role in dashboard access. Both the server and database check staff privileges. Enrolled accounts must complete the second factor to access restricted records.

## Daily operations

**Leads and callbacks.** Search by name or mobile, plus city or email for leads. Choose a status and apply **Search**. Select a name to review the submission, attribution, consent and any calculator snapshot. Treat estimates as customer-supplied. Saving a status or internal note records the change in the enquiry history. Times display in IST. Counts in **Overview** exclude callbacks. Administrators can expand **Notifications** to see the recorded provider attempts for each enquiry.

**CSV.** Export downloads all rows matching the applied filter. The server logs the export before returning a file. Narrow searches over 3,000 rows or 3.5 MB. Store files only in approved locations. Treat exported fields as untrusted text when importing into a spreadsheet. Quoting and formula escaping reduce [CSV injection risk](https://owasp.org/www-community/attacks/CSV_Injection), but spreadsheet software may discard escaping after a save and reopen. Purge obsolete copies under the approved retention policy.

**Publishing.** Use **Blog**, **Projects** or **Testimonials**. Save a draft while reviewing details. Before approving an entry, verify its wording, source, image permissions and any customer consent. Use the approved name and words for a testimonial. Leave unverified project location and capacity empty. For blog posts, complete the author's name, summary, article, slug, featured image, alt text and both SEO fields. Remove draft and placeholder text only after review. Check both the verification and publication boxes to go live. To withdraw an entry, clear the publication checkbox and save. Permanent deletion is available only for drafts. A published article keeps its first publication date after corrections. Changing its slug changes its public URL.

The editor supports headings, lists, emphasis, quotations and links. Select the text before applying a link. Use a local path such as `/contact` or a full HTTPS destination. Article HTML is filtered through an allowlist. Test public links and review page appearance on a phone before announcing an article.

**Media.** JPEG, PNG, WebP and AVIF uploads may be up to 4 MiB and 32 megapixels. The server re-encodes still images as WebP, limited to 1,920 pixels on the longest edge. The Supabase `media` bucket is public, including draft uploads. Never upload sensitive files. Replacing an image or deleting its entry leaves the original file in Storage. A failed database write after upload can also leave an unused file. Periodically compare objects against live and draft references, then have the storage administrator remove confirmed orphans.

**Business settings.** Update verified public contacts, address, GST or registration, privacy contact, approved retention wording and the Google review URL. The retention field updates public policy text only. The organisation must separately run and verify its deletion process. Edit subsidy guidance after checking the official portal. Updating a public email here leaves the server's notification recipient unchanged.

**Pages and SEO.** Choose an enabled page and select **Open** before editing. Set the title and description or add one supplementary heading and paragraph. Clear both block fields to remove the section. Editing another page's section while this form is open can cause a version conflict. Copy your edits, reload the latest version and retry.

**Calculator.** Set monthly generation and usable area per kW. Leave both price fields blank until the business approves a range. Recheck results against an independently worked example after changes.

**Audit log.** Administrators can review the actor UUID, record, time, changed field names and export counts. Use the Auth user list to identify a UUID. Lead history holds previous notes. Collect only the personal data needed for the enquiry.

## Checks before launch

- Sign in with each role in a staging project. Verify direct access to `/admin?tab=leads` as sales shows only the overview, and that editors cannot see the audit log. Test the database policy suite separately.
- Submit a staging lead, edit it, inspect its history, export a filtered CSV and check the logged row count. Open the same record in two tabs and confirm a stale update fails.
- Publish a reviewed staging article and project, confirm their public pages, then unpublish and verify that anonymous users lose access. Confirm public settings update. Test a rejected media upload.
- Exercise TOTP verification, account recovery and sign-out on real devices. Confirm no private records appear after logout.

The isolated browser smoke test used local API stand-ins. It checked sign-in and sign-out, sales routing, lead edits, audited CSV download, article draft and image upload, calculator settings and the start of authenticator enrolment. It did not exercise live Supabase Auth, Storage or TOTP verification. The separate unit tests in `tests/admin.test.ts` cover article sanitisation, CSV escaping and filter validation.
