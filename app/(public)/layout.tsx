import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Widgets } from "@/components/conversion/Widgets";
import { getSettings } from "@/lib/content";
import { JsonLd, organization } from "@/lib/seo";
import "./public.css";
export const revalidate = 300;
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const { contact } = await getSettings();
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Header />
      <main id="main">{children}</main>
      <Footer info={contact} />
      <Widgets phone={contact.phone} whatsapp={contact.whatsapp} />
      <JsonLd data={organization(contact)} />
    </>
  );
}
