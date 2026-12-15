import { offered } from "./services.config";

export const brand = "Secure Hind Pay";
export function resolveOrigin(env: Record<string, string | undefined>) {
  const configured = env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) return new URL(configured).origin;
  // Vercel also exposes the production domain to preview builds. Keep those
  // previews on their own origin for links, metadata and form validation.
  const host =
    env.VERCEL_ENV === "production"
      ? env.VERCEL_PROJECT_PRODUCTION_URL || env.VERCEL_URL
      : env.VERCEL_URL;
  return host ? new URL(`https://${host}`).origin : "http://localhost:3000";
}
export const origin = resolveOrigin(process.env);
export const contact = {
  phone: "",
  whatsapp: "",
  email: "",
  address: "",
  gst: "",
  reviewUrl: "",
  privacyEmail: "",
  retention: "",
};
export const subsidy = {
  text: "Residential rooftop solar may qualify for support under PM Surya Ghar. Check the application process and your distribution company’s requirements before committing to a system.",
};
export const portal = "https://pmsuryaghar.gov.in/";
export const locations: {
  city: string;
  slug: string;
  description: string;
  discom: string;
  officialUrl: string;
  planning: string;
}[] = [];
export const locationPath = (slug: string) => "/solar-installation-" + slug;
export const proof: { value: string; label: string }[] = [];
export const panelLabels: ("Cell" | "Frame" | "Glass" | "Junction box")[] = [];
export const pages: Record<string, [string, string]> = {
  "/": [
    "Rooftop Solar Solutions in India",
    "Explore rooftop solar with Secure Hind Pay. Estimate system size and generation from your electricity bill and roof area, or request a free solar consultation.",
  ],
  "/about": [
    "About Secure Hind Pay",
    "Learn how Secure Hind Pay helps you explore rooftop solar and what information to bring to a consultation.",
  ],
  "/solar-solutions": [
    "Solar system comparison",
    "Compare grid connections and storage options before planning a rooftop solar installation.",
  ],
  "/installation-process": [
    "Solar Installation Process",
    "Follow the five stages of a rooftop solar installation, from reviewing your electricity bill to site assessment, approvals and commissioning.",
  ],
  "/solar-savings-calculator": [
    "Solar Savings Calculator for India",
    "Estimate solar capacity, monthly generation and potential bill savings in rupees using your actual consumption, tariff and rooftop area.",
  ],
  "/projects": [
    "Rooftop Solar Projects",
    "Browse published rooftop solar installations by category and explore an interactive roof comparison.",
  ],
  "/blog": [
    "Solar Guides and Insights",
    "Read practical guides on rooftop solar, electricity bills and planning for a solar installation in India.",
  ],
  "/faqs": [
    "Rooftop Solar FAQs",
    "Find answers about roof area, electricity bills, grid connections and solar subsidies, plus a glossary of common terms.",
  ],
  "/contact": [
    "Contact Secure Hind Pay",
    "Request a free solar consultation or ask for a callback to discuss your rooftop, electricity use and installation requirements.",
  ],
  "/privacy-policy": [
    "Privacy Policy",
    "How Secure Hind Pay uses enquiry details and analytics, and how to withdraw consent, request a correction or ask for deletion.",
  ],
  "/terms-and-conditions": [
    "Terms and Conditions",
    "Read the terms for using Secure Hind Pay’s solar calculator, consultation forms and rooftop solar information.",
  ],
  ...Object.fromEntries(offered.map((s) => [s.path, [s.label, s.description]])),
  ...Object.fromEntries(
    locations.map((l) => [locationPath(l.slug), ["Solar installation in " + l.city, l.description]]),
  ),
};
export const pagePaths = Object.keys(pages);
