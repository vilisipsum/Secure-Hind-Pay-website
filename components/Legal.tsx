import type { contact } from "@/config/site";
import Link from "next/link";
export function Legal({ info, privacy }: { info: typeof contact; privacy: boolean }) {
  const email = info.privacyEmail || info.email;
  return (
    <article className="bound section copy legal">
      <strong className="warning">Draft, not legal advice – review before publishing.</strong>
      <p>[EDIT: effective date] · Secure Hind Pay · {info.address || "[EDIT: address]"}</p>
      {privacy ? (
        <>
          <h2>What information do we use?</h2>
          <p>
            When you request a consultation, we collect your name, mobile and WhatsApp numbers, email, city,
            PIN code, property type, electricity use, selected solution, preferred contact time and any
            message or calculator details you choose to send. A callback request only asks for your name,
            mobile number, preferred time and consent.
          </p>
          <p>
            We also record your consent wording, version and time, enquiry page and campaign source. Spam
            checks can process network and browser information. Rate limiting uses a protected identifier
            derived from your network address. Please leave out identity documents, bank details and
            electricity account numbers.
          </p>
          <h2>What happens when you submit?</h2>
          <p>
            We use your details to respond to the request, estimate a suitable system and follow up by phone,
            email or WhatsApp. We keep an enquiry history for those purposes. We do not ask for permission to
            send unrelated promotions in this form.
          </p>
          <p>
            Authorised staff and service providers may process these details for hosting, database storage,
            spam prevention and delivery. The configured providers may include Vercel, Supabase, Cloudflare,
            Resend and WhatsApp. Choosing a map or external link connects you to the relevant provider. [EDIT:
            confirmed processors, regions and data transfers]
          </p>
          <h2>Browser storage and analytics</h2>
          <p>
            This tab can remember your form draft, estimate and campaign source in session storage. Close the
            tab on a shared device. We store your cookie preference locally. When configured, optional Google
            Analytics measures page views, form steps, calculator use and contact clicks after you agree. You
            can change this using{" "}
            <button className="inline-link" data-privacy-settings>
              Cookie settings
            </button>
            .
          </p>
          <h2>How long do we keep your data?</h2>
          <p>
            Our retention period for enquiries and backups is {info.retention || "[EDIT: retention period]"}.
            After that, delete or anonymise the records unless applicable law requires continued retention.
          </p>
          <h2>How can you withdraw consent or request deletion?</h2>
          <p>
            Contact{" "}
            {email ? (
              <a className="inline-link" href={"mailto:" + email}>
                {email}
              </a>
            ) : (
              "[EDIT: privacy email]"
            )}{" "}
            to withdraw your consent, ask for access, correct or erase information, nominate someone to
            exercise applicable rights, or raise a grievance. Include the number or email used in the request
            so we can verify it. Withdrawing consent may end follow-up. It does not affect processing already
            completed.
          </p>
          <p>
            For unresolved complaints, check applicable grievance and escalation procedures with the Data
            Protection Board of India. [EDIT: grievance contact and response timeline]
          </p>
          <p>
            This service is intended for adults. If a child submitted information, please contact us to
            arrange deletion.
          </p>
          <p>
            Review against India’s{" "}
            <a
              className="inline-link"
              href="https://www.meity.gov.in/static/uploads/2024/02/Digital-Personal-Data-Protection-Act-2023.pdf"
            >
              Digital Personal Data Protection Act, 2023
            </a>{" "}
            and the{" "}
            <a
              className="inline-link"
              href="https://www.meity.gov.in/static/uploads/2025/11/53450e6e5dc0bfa85ebd78686cadad39.pdf"
            >
              2025 Rules
            </a>
            , including commencement dates.
          </p>
        </>
      ) : (
        <>
          <h2>Using the website</h2>
          <p>
            Use this site to learn about rooftop solar and request a discussion. Only submit accurate
            information you have permission to share. Do not interfere with the forms, security checks or
            other visitors’ access.
          </p>
          <h2>Estimates and site suitability</h2>
          <p>
            All generation, savings, cost and payback figures are indicative estimates, not a quotation or
            guarantee. Actual results depend on a site survey, daylight, shade, equipment, tariffs, charges
            and usage. Illustrations show possible layouts. Obtain a qualified assessment before any roofing
            or electrical work.
          </p>
          <h2>Enquiries and agreements</h2>
          <p>
            A request for a free consultation creates no installation contract. Availability, price,
            equipment, support, timing, cancellation rights and warranties must be confirmed separately in
            writing. Your distribution company determines applicable connection and metering requirements.
          </p>
          <h2>Official schemes and other websites</h2>
          <p>
            For subsidies,{" "}
            <a className="inline-link" href="https://pmsuryaghar.gov.in/">
              verify current eligibility
            </a>{" "}
            on the official government portal. A programme reference does not imply government affiliation or
            approval. External providers have their own terms.
          </p>
          <h2>Rights and complaints</h2>
          <p>
            Permission may be needed to reuse site material. Nothing here limits rights that cannot lawfully
            be excluded. [EDIT: legal entity, applicable jurisdiction and dispute process]
          </p>
          <p>
            <Link className="inline-link" href="/contact">
              Contact us
            </Link>{" "}
            with questions or see the{" "}
            <Link className="inline-link" href="/privacy-policy">
              Privacy Policy
            </Link>{" "}
            for data requests.
          </p>
        </>
      )}
    </article>
  );
}
