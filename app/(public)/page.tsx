import { pageMetadata } from "@/lib/seo";
import { getProjects, getReviews, getSettings } from "@/lib/content";
import { proof } from "@/config/site";
import { Hero } from "@/components/solar/Hero";
import { Showcase } from "@/components/solar/Showcase";
import { Calculator } from "@/components/conversion/Calculator";
import { Benefits, Solutions, Timeline, FAQ, Finale, Reviews, ContentBlock } from "@/components/Sections";
import { Gallery, ScrollStory } from "@/components/Story";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function generateMetadata() {
  return pageMetadata("/");
}
export default async function Home() {
  const [settings, projects, reviews] = await Promise.all([getSettings(), getProjects(), getReviews()]);
  return (
    <>
      <Hero />
      {proof.length > 0 && (
        <dl className="bound proof">
          {proof.map((p) => (
            <div key={p.label}>
              <dt>{p.label}</dt>
              <dd>{p.value}</dd>
            </div>
          ))}
        </dl>
      )}
      <Benefits />
      <Solutions />
      <ContentBlock block={settings.blocks["/"]} />
      <Timeline />
      <section className="soft" id="calculator">
        <div className="bound section">
          <h2 className="section-title">How much could you save?</h2>
          <Calculator preview assumptions={settings.calculator} />
        </div>
      </section>
      <div className="bound section">
        <Showcase />
      </div>
      {!!projects.length && (
        <section className="bound section">
          <h2>Solar projects</h2>
          <Gallery projects={projects} />
          <Link className="text-link" href="/projects">
            All projects <ArrowRight size={17} />
          </Link>
        </section>
      )}
      <Reviews items={reviews} />
      <FAQ subsidyText={settings.subsidy.text} />
      <Finale info={settings.contact} />
      <ScrollStory />
    </>
  );
}
