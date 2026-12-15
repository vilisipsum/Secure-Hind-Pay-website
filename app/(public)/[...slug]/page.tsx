import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { brand, pages, pagePaths, locations, locationPath, origin } from "@/config/site";
import { offered } from "@/config/services.config";
import { getSettings, getArticle, getProjects, getPosts, type Article } from "@/lib/content";
import { absolute, Breadcrumbs, JsonLd, pageMetadata } from "@/lib/seo";
import { sanitizeArticle } from "@/lib/admin/article";
import { Contacts } from "@/components/Footer";
import { Areas, Compare, ContentBlock, FAQ, Finale, Timeline } from "@/components/Sections";
import { Gallery, ScrollStory } from "@/components/Story";
import { LeadForm } from "@/components/conversion/LeadForm";
import { CallbackForm } from "@/components/conversion/CallbackForm";
import { Calculator } from "@/components/conversion/Calculator";
import { Legal } from "@/components/Legal";

type Input = { params: Promise<{ slug: string[] }> };
export const revalidate = 300;
export function generateStaticParams() {
  return pagePaths.filter((p) => p !== "/").map((p) => ({ slug: p.slice(1).split("/") }));
}
async function resolvePage({ params }: Input) {
  const { slug } = await params;
  const path = "/" + slug.join("/");
  const post = slug[0] === "blog" && slug.length === 2 ? await getArticle(slug[1]) : null;
  if (!Object.hasOwn(pages, path) && !post) notFound();
  return { path, post };
}
export async function generateMetadata(input: Input) {
  const { path, post } = await resolvePage(input);
  return pageMetadata(path, post);
}
const formServices = offered.map(({ label, value }) => ({ label, value }));
function Published({ post }: { post: Article }) {
  return (
    <article className="bound section copy">
      <JsonLd
        data={{
          "@type": "Article",
          headline: post.title,
          description: post.excerpt,
          image: absolute(post.image_url),
          datePublished: post.published_at,
          dateModified: post.updated_at,
          author: { "@type": "Person", name: post.author },
          publisher: { "@id": origin + "/#company" },
          mainEntityOfPage: absolute("/blog/" + post.slug),
        }}
      />
      <p>
        By {post.author} ·{" "}
        <time dateTime={post.published_at}>
          {new Date(post.published_at).toLocaleDateString("en-IN", {
            dateStyle: "long",
            timeZone: "Asia/Kolkata",
          })}
        </time>
      </p>
      <Image className="article-art" src={post.image_url} alt={post.alt} width={900} height={510} />
      <div className="editorial" dangerouslySetInnerHTML={{ __html: sanitizeArticle(post.content) }} />
      <Link href="/blog" className="text-link">
        More solar guides <ArrowRight size={18} />
      </Link>
    </article>
  );
}
async function Blog() {
  const posts = await getPosts();
  return (
    <div className="bound section">
      {posts.length ? (
        <div className="gallery">
          {posts.map((p) => (
            <Link key={p.id} href={"/blog/" + p.slug}>
              <Image src={p.image_url} alt={p.alt} width={720} height={480} />
              <h2>{p.title}</h2>
              <p>{p.excerpt}</p>
            </Link>
          ))}
        </div>
      ) : (
        <div className="notice">
          <h2>Looking for a solar guide?</h2>
          <p>
            Our first articles are awaiting expert review. The FAQ covers roof sizing, power cuts and your
            electricity bill.
          </p>
          <Link href="/faqs" className="text-link">
            Read solar FAQs <ArrowRight size={18} />
          </Link>
        </div>
      )}
    </div>
  );
}
async function Body({ path, post }: { path: string; post: Article | null }) {
  const { calculator, subsidy, contact } = await getSettings();
  const service = offered.find((s) => s.path === path);
  const location = locations.find((l) => locationPath(l.slug) === path);
  if (post) return <Published post={post} />;
  if (service || location)
    return (
      <>
        <div className="bound section split service-detail">
          <article className="copy">
            {service ? (
              <>
                <JsonLd
                  data={{
                    "@type": "Service",
                    url: absolute(path),
                    name: service.label,
                    description: service.description,
                    provider: { "@id": origin + "/#company" },
                  }}
                />
                <h2>How do I plan for {service.label.toLowerCase()}?</h2>
                <p>{service.detail}</p>
                {offered
                  .filter((s) => s !== service)
                  .map((s) => (
                    <Link key={s.value} className="text-link" href={s.path}>
                      {s.label}
                      <ArrowRight size={18} />
                    </Link>
                  ))}
              </>
            ) : (
              location && (
                <>
                  <h2>What matters in {location.city}?</h2>
                  <p>{location.planning}</p>
                  <a className="text-link" href={location.officialUrl}>
                    {location.discom} requirements
                  </a>
                </>
              )
            )}
            <Link className="text-link" href="/solar-savings-calculator">
              Estimate your system <ArrowRight size={18} />
            </Link>
            <Link className="text-link" href="/installation-process">
              Installation steps <ArrowRight size={18} />
            </Link>
          </article>
          <LeadForm services={formServices} defaultService={service?.value} />
        </div>
        <div className="soft">
          <div className="bound section split">
            <Compare />
            <Areas />
          </div>
        </div>
        <FAQ subsidyText={subsidy.text} />
      </>
    );
  switch (path) {
    case "/solar-solutions":
      // Keep the educational comparison accessible even if every offer is disabled.
      return (
        <section className="bound section split service-detail">
          <Compare />
          <div>
            {offered.map((s) => (
              <Link key={s.value} href={s.path} className="text-link">
                {s.label}
                <ArrowRight size={18} />
              </Link>
            ))}
            <Link className="text-link" href="/solar-savings-calculator">
              Estimate your system <ArrowRight size={18} />
            </Link>
          </div>
        </section>
      );
    case "/solar-savings-calculator":
      return (
        <section className="soft">
          <div className="bound section">
            <Calculator assumptions={calculator} />
          </div>
        </section>
      );
    case "/contact":
      return (
        <div className="bound section contact-wrap">
          <div className="contact-main">
            <LeadForm services={formServices} />
            <div className="copy contact-info">
              <h2>Contact details</h2>
              <Contacts info={contact} placeholders />
              {contact.address && (
                <details>
                  <summary>View on Google Maps</summary>
                  <iframe
                    loading="lazy"
                    title="Secure Hind Pay on Google Maps"
                    referrerPolicy="no-referrer"
                    width="100%"
                    height="295"
                    src={"https://www.google.com/maps?output=embed&q=" + encodeURIComponent(contact.address)}
                  />
                </details>
              )}
            </div>
          </div>
          <div>
            <CallbackForm />
            <Areas />
          </div>
        </div>
      );
    case "/installation-process":
      return (
        <>
          <Timeline full />
          <ScrollStory />
          <div className="soft">
            <FAQ subsidyText={subsidy.text} />
          </div>
        </>
      );
    case "/about":
      return (
        <>
          <section className="bound section split">
            <div className="copy">
              <h2>What can you expect from a consultation?</h2>
              <p>
                Secure Hind Pay focuses on rooftop solar. Start with your monthly electricity use, the hours
                you run your appliances and the area of your roof that gets sunlight. Together, these help you
                decide what to ask about system size, grid connection and a site visit.
              </p>
              <Link className="text-link" href="/solar-solutions">
                Explore rooftop solar <ArrowRight size={18} />
              </Link>
            </div>
            <Image
              className="feature-art"
              src="/images/night.webp"
              width={860}
              height={540}
              alt="Illustrated solar home with warm lighting at night"
            />
          </section>
          <div className="soft">
            <div className="bound section split">
              <Areas />
              <section className="copy">
                <h2>Business information</h2>
                <p>{brand}</p>
                <Contacts info={contact} />
                {!contact.gst && <p>[EDIT: GST or registration]</p>}
              </section>
            </div>
          </div>
        </>
      );
    case "/projects":
      return (
        <div className="bound section">
          <Gallery projects={await getProjects()} />
          {contact.reviewUrl &&
            /^https:\/\/([a-z0-9-]+\.)*(google\.com|google\.co\.in|g\.page|maps\.app\.goo\.gl)\//i.test(
              contact.reviewUrl,
            ) && (
              <a className="text-link" href={contact.reviewUrl}>
                Share your experience on Google <ArrowRight size={18} />
              </a>
            )}
        </div>
      );
    case "/blog":
      return <Blog />;
    case "/faqs":
      return (
        <>
          <FAQ full subsidyText={subsidy.text} />
          <div className="soft">
            <div className="bound section split">
              <Compare />
              <div className="copy">
                <h2>Solar glossary</h2>
                <dl>
                  {[
                    ["kW", "Kilowatts measure power, including a system’s rated capacity."],
                    ["kWh", "A kilowatt-hour is one unit of electricity on an Indian bill."],
                    ["DISCOM", "The electricity distribution company serving your connection."],
                    ["Inverter", "Converts the direct current from solar panels into alternating current."],
                    [
                      "Net metering",
                      "A billing arrangement that accounts for energy imported from and exported to the grid. Local rules apply.",
                    ],
                  ].map(([term, meaning]) => (
                    <div key={term}>
                      <dt>{term}</dt>
                      <dd>{meaning}</dd>
                    </div>
                  ))}
                </dl>
                <Link className="text-link" href="/solar-solutions">
                  Explore solar solutions <ArrowRight size={18} />
                </Link>
              </div>
            </div>
          </div>
        </>
      );
    case "/privacy-policy":
    case "/terms-and-conditions":
      return <Legal privacy={path === "/privacy-policy"} info={contact} />;
    default:
      notFound();
  }
}
export default async function Page(input: Input) {
  const { path, post } = await resolvePage(input);
  const { blocks, contact } = await getSettings();
  const [title, summary] = post ? [post.title, post.excerpt] : pages[path];
  const legal = path === "/privacy-policy" || path === "/terms-and-conditions";
  return (
    <>
      <div className="page-heading">
        <div className="bound">
          <Breadcrumbs path={path} name={title} />
          <h1>{title}</h1>
          {!legal && <p>{summary}</p>}
        </div>
      </div>
      <ContentBlock block={blocks[path]} />
      <Body path={path} post={post} />
      {!legal && path !== "/contact" && <Finale info={contact} />}
    </>
  );
}
