import Link from "next/link";
import Image from "next/image";
import { RooftopImage } from "./solar/RooftopImage";
import { ArrowRight, ArrowUpRight, Plus, Sun, LandPlot, IndianRupee, Unplug, Leaf } from "lucide-react";
import { offered } from "@/config/services.config";
import { locations, locationPath, portal, contact } from "@/config/site";
import { waLink } from "./Footer";
import type { Testimonial } from "@/lib/content";

const benefits = [
  [
    IndianRupee,
    "Lower grid bills",
    "Solar power you use on site can reduce the units you buy from the grid.",
  ],
  [
    LandPlot,
    "Use existing space",
    "An open roof can produce electricity without taking up garden or floor space.",
  ],
  [Sun, "Daytime power", "Run appliances while the sun is out to use more of your own generation."],
  [Leaf, "Clean generation", "Photovoltaic cells produce electricity from sunlight without burning fuel."],
  [Unplug, "Storage options", "Compatible storage can shift some daytime generation into the evening."],
] as const;
export function Benefits() {
  return (
    <section id="why-solar" className="bound section">
      <h2>Why go solar?</h2>
      <div className="benefits">
        {benefits.map(([Icon, title, text]) => (
          <article key={title} className="benefit">
            <Icon aria-hidden />
            <h3>{title}</h3>
            <p>{text}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
export function Solutions() {
  return (
    <section className="soft">
      <div className="bound section split">
        <Image
          className="feature-art"
          width={900}
          height={760}
          sizes="(max-width:760px) 100vw, 48vw"
          src="/images/day.webp"
          quality={85}
          alt="Sunlight falling across a solar roof on an illustrated modern home"
        />
        <div className="service-list">
          <h2>Solar solutions for your roof</h2>
          {offered.map((s) => (
            <Link key={s.value} href={s.path}>
              <span>
                <h3>{s.label}</h3>
                <p>{s.description}</p>
              </span>
              <ArrowUpRight aria-hidden />
            </Link>
          ))}
          <Link className="text-link" href="/solar-solutions#compare">
            Compare system types <ArrowRight size={18} />
          </Link>
        </div>
      </div>
    </section>
  );
}
const steps = [
  [
    "Review your bill",
    "Find the monthly units, tariff and sanctioned load on a recent bill. Note when you use the most electricity.",
  ],
  [
    "Assess the roof",
    "A site survey checks usable space, shade, roof condition and safe maintenance access.",
  ],
  [
    "Plan the system",
    "Review a layout, expected generation, equipment details and an itemised quote. Check connection requirements with your DISCOM.",
  ],
  [
    "Install and inspect",
    "After the necessary permissions, qualified installers mount the panels, connect the inverter and check electrical safety.",
  ],
  [
    "Connect and monitor",
    "Complete applicable inspections and metering, then check generation against your usage throughout the year.",
  ],
];
export function Timeline({ full = false }: { full?: boolean }) {
  return (
    <section className="bound section split steps">
      <div>
        <h2>How does solar installation work?</h2>
        <p>
          Start with your electricity bill and a clear view of your roof. The exact steps and approvals depend
          on your site and local distribution company.
        </p>
        <Link className="text-link" href={full ? "/contact#consultation" : "/installation-process"}>
          {full ? "Request a consultation" : "View the installation process"} <ArrowRight size={18} />
        </Link>
      </div>
      <ol className="timeline">
        {steps.map(([title, body], i) => (
          <li key={title}>
            <span className="step-track" />
            <span className="step-index">{i + 1}</span>
            <h3>{title}</h3>
            <p>{body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
export function ContentBlock({ block }: { block?: { title: string; body: string } }) {
  if (!block?.title || !block.body) return null;
  return (
    <section className="bound section copy">
      <h2>{block.title}</h2>
      <p className="whitespace-pre-line">{block.body}</p>
    </section>
  );
}
export function Reviews({ items }: { items: Testimonial[] }) {
  if (!items.length) return null;
  return (
    <section className="soft">
      <div className="bound section">
        <h2>What customers say</h2>
        <div className="gallery">
          {items.map((item) => (
            <figure key={item.id}>
              <blockquote>“{item.quote}”</blockquote>
              <figcaption>
                {item.name}
                {item.location && " · " + item.location}
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
export function Areas() {
  return (
    <section className="copy">
      <h2>Where is service available?</h2>
      {locations.length ? (
        locations.map((l) => (
          <Link className="text-link" key={l.slug} href={locationPath(l.slug)}>
            {l.city}
            <ArrowRight size={16} />
          </Link>
        ))
      ) : (
        <p>[EDIT: verified service areas]</p>
      )}
      <p>Include your city and PIN code in your enquiry so we can check coverage.</p>
    </section>
  );
}
export function Compare() {
  return (
    <section className="copy" id="compare">
      <h2>How do solar systems compare?</h2>
      <p>
        Grid access and backup needs are the two main differences. An on-grid system draws from the network
        when generation falls short. An off-grid system needs another supply for those hours. A hybrid system
        can combine a grid connection and battery storage. Ask which options are available for your site.
      </p>
      <table>
        <caption>System types for reference</caption>
        <thead>
          <tr>
            <th scope="col">Type</th>
            <th scope="col">Grid use</th>
            <th scope="col">After sunset</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">On-grid</th>
            <td>Connected</td>
            <td>Uses grid power</td>
          </tr>
          <tr>
            <th scope="row">Off-grid</th>
            <td>Independent</td>
            <td>Needs storage or another source</td>
          </tr>
          <tr>
            <th scope="row">Hybrid</th>
            <td>Connected</td>
            <td>Can use storage or grid power</td>
          </tr>
        </tbody>
      </table>
    </section>
  );
}
const questions = [
  [
    "How many solar panels will fit on my roof?",
    "Start with the shade-free area after excluding water tanks, stairwells and access paths. Divide that area by the space required for a panel, including spacing between rows. A site survey can confirm the actual layout, roof strength, mounting angle and safe clearances.",
  ],
  [
    "How much could I save on my electricity bill?",
    "Your bill depends on how much solar power you use directly and how your distribution company credits any surplus. Enter the kWh and tariff from your bill into the calculator for a first estimate. Fixed charges, tariff slabs and seasonal changes can affect the final amount.",
  ],
  [
    "Will solar panels work during a power cut?",
    "An ordinary grid-connected system shuts down during an outage to keep the network safe. If you need backup, specify the appliances you want to run and for how long. A qualified installer can check whether a compatible inverter, isolation equipment and battery are needed.",
  ],
  [
    "Do solar panels work on cloudy days?",
    "Solar panels can generate electricity from diffuse sunlight, so a cloudy day can still contribute to your monthly total. The output falls when less light reaches the cells. Compare production across seasons and consider shade from nearby buildings and trees when planning your system.",
  ],
  [
    "What should I have ready for a consultation?",
    "Have a recent electricity bill, your city and PIN code, the approximate usable roof area and any concerns about shade or access. If possible, check several months of bills to see how much your use varies. Leave out account numbers and payment details.",
  ],
];
export function FAQ({ subsidyText, full = false }: { subsidyText: string; full?: boolean }) {
  return (
    <section className="bound section split faq">
      <div>
        <h2>{full ? "Planning your rooftop system" : "Frequently asked questions"}</h2>
        {!full && (
          <Link href="/faqs" className="text-link">
            See all FAQs <ArrowRight size={18} />
          </Link>
        )}
      </div>
      <div>
        {[
          ...questions.slice(0, full ? 5 : 4),
          ["Is a subsidy available for rooftop solar?", subsidyText],
        ].map(([q, a], idx) => (
          <details key={q}>
            <summary>
              {q}
              <Plus aria-hidden size={20} />
            </summary>
            <p>
              {a}
              {idx === 1 && (
                <>
                  {" "}
                  These are indicative estimates, not a quotation or guarantee.{" "}
                  <Link className="inline-link" href="/solar-savings-calculator">
                    Calculate your solar savings
                  </Link>
                  .
                </>
              )}
              {a === subsidyText && (
                <>
                  {" "}
                  Please{" "}
                  <a className="inline-link" href={portal}>
                    verify current eligibility
                  </a>{" "}
                  on the official government portal.
                </>
              )}
            </p>
          </details>
        ))}
      </div>
    </section>
  );
}
export function Finale({ info }: { info: typeof contact }) {
  const phone = info.whatsapp ? waLink(info.whatsapp) : info.phone ? "tel:+91" + info.phone : "";
  return (
    <section className="finale">
      <RooftopImage view="night" alt="" />
      <div className="bound section">
        <h2>Ready to Make the Switch to Solar?</h2>
        <div className="actions">
          <Link className="btn gold" href="/contact#consultation">
            Get a Free Consultation <ArrowRight size={18} />
          </Link>
          {phone ? (
            <a
              className="btn ghost"
              data-event={info.whatsapp ? "whatsapp_click" : "call_click"}
              href={phone}
            >
              Talk to Our Solar Expert <ArrowUpRight size={18} />
            </a>
          ) : (
            <Link href="/contact#callback" className="btn ghost">
              Talk to Our Solar Expert <ArrowRight size={18} />
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
