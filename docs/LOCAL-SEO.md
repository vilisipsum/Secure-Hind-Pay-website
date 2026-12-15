# Secure Hind Pay local launch plan

## Google Business Profile checklist

- [ ] Confirm how customers meet the team. If staff only visit customer sites, hide the business address and list verified cities or PIN codes. Keep private addresses out of the website, map and structured data. Show a storefront only when customers can visit a staffed, signed location. Follow [Google’s service-area guidance](https://support.google.com/business/answer/9157481?hl=en).
- [ ] Search Maps for an existing profile. Claim it or create one eligible profile using a business-controlled account. Complete verification. Use the real trading name on the signboard and the closest available primary category. Check [Google’s representation rules](https://support.google.com/business/answer/3038177?hl=en).
- [ ] Confirm hours, holiday closures, phone, website and service scope. Match the website’s [business settings](ADMIN.md) and [enabled services](../config/services.config.ts). Upload genuine photos cleared for public use. Keep customer addresses, faces, meter IDs and bills out of view.
- [ ] Test the phone and website links on a mobile. To identify profile enquiries, append `?utm_source=google&utm_medium=organic&utm_campaign=business_profile` to the public website link. Confirm the campaign in a test lead.

## Directory records

Check [Google Business Profile](https://business.google.com/), [Justdial](https://www.justdial.com/Free-Listing), [Sulekha](https://www.sulekha.com/), IndiaMART, [Bing Places](https://www.bing.com/forbusiness/) and [Apple Maps via Apple Business](https://business.apple.com/). Claim existing records first. Skip channels that require an unsupported service or a private address to be displayed.

Keep a row per directory with the public URL, account owner, verification status, last check and pending corrections. Compare the name, public address or coverage, phone, hours and domain with the website.

## Review request

Copy the [Google review link](https://support.google.com/business/answer/3474122?hl=en), test that it opens the correct profile and save it in **Business settings → Google review link**. Replace the token below before sending.

> Thank you for choosing Secure Hind Pay. Would you like to share your experience on Google? We welcome honest feedback. A review is optional. Please leave out personal details and bill information. {{verified_google_review_url}}

Ask real customers after service using a channel they have agreed to. Use the same invitation regardless of satisfaction. Avoid incentives, rating requests and staff quotas under [Google’s review policy](https://support.google.com/contributionpolicy/answer/7400114?hl=en). Reply without disclosing job details. Obtain separate permission before featuring a testimonial.

## Keyword plan by city and intent

Copy these examples for each confirmed service area. Replace the tokens with actual names. Record the local-language wording customers use, evidence source, page owner and review date.

| Intent | Example search | Destination |
| --- | --- | --- |
| Find an installer | rooftop solar installation {{city}} | `/solar-installation-{{city-slug}}` |
| Estimate feasibility | solar savings calculator {{city}} | `/solar-savings-calculator` |
| Understand approvals | {{discom}} rooftop solar application steps | `/installation-process` or a reviewed guide |
| Check support | rooftop solar subsidy {{state}} | `/faqs` with [official eligibility guidance](https://pmsuryaghar.gov.in/) |
| Contact the team | Secure Hind Pay {{city}} contact | `/contact` |

Add a city to [locations](../config/site.ts) only after confirming coverage. Supply a unique description, local planning guidance, DISCOM name and official URL. Rebuild and check the page and sitemap. If only the city name changes, keep the topic on `/solar-solutions`.

## First 30 days

- [ ] **Days 1–3** — Verify Search Console, submit `/sitemap.xml` and inspect the homepage, solutions and calculator URLs. Test both consent choices. With analytics enabled, check `calculator_used`, `form_start`, `form_step_complete`, `whatsapp_click` and `call_click`. Confirm each successful submission produces exactly one `generate_lead` event.
- [ ] **Days 4–7** — Complete the profile checklist, reconcile directory records and test callback delivery.
- [ ] **Days 8–14** — Begin eligible review invitations. Review search queries and anonymised enquiry themes. Have a solar specialist check one draft before publication.
- [ ] **Days 15–21** — Publish approved material, link it to the calculator and relevant service, and check mobile readability. Reply to feedback.
- [ ] **Days 22–30** — Compare search impressions, clicks, enquiries and qualified leads by landing page and source. Report callbacks separately. Investigate broken links or form drop-offs, then assign next month’s fixes and topics.
