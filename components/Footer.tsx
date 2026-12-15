import Link from "next/link";
import { ArrowRight, Phone, Mail, MapPin, MessagesSquare } from "lucide-react";
import { Logo } from "./Logo";
import { contact, locations, locationPath } from "@/config/site";
import { offered } from "@/config/services.config";
export const waLink = (phone: string) =>
  "https://wa.me/91" +
  phone.replace(/\D/g, "").slice(-10) +
  "?text=" +
  encodeURIComponent("Hello Secure Hind Pay, I’d like to discuss rooftop solar for my property.");
export function Contacts({ info, placeholders = false }: { info: typeof contact; placeholders?: boolean }) {
  return (
    <address className="contact-lines">
      {info.phone ? (
        <a href={"tel:+91" + info.phone.replace(/\D/g, "").slice(-10)} data-event="call_click">
          <Phone />
          {info.phone}
        </a>
      ) : (
        placeholders && <span>[EDIT: phone]</span>
      )}
      {info.whatsapp ? (
        <a href={waLink(info.whatsapp)} data-event="whatsapp_click">
          <MessagesSquare />
          WhatsApp
        </a>
      ) : (
        placeholders && <span>[EDIT: WhatsApp]</span>
      )}
      {info.email ? (
        <a href={"mailto:" + info.email}>
          <Mail />
          {info.email}
        </a>
      ) : (
        placeholders && <span>[EDIT: email]</span>
      )}
      {info.address ? (
        <span>
          <MapPin />
          {info.address}
        </span>
      ) : (
        placeholders && <span>[EDIT: address]</span>
      )}
      {info.gst && <span>GST or registration {info.gst}</span>}
    </address>
  );
}
export function Footer({ info }: { info: typeof contact }) {
  return (
    <footer className="site-footer">
      <div className="bound">
        <div className="footer-top">
          <div>
            <Logo />
            <Contacts info={info} />
          </div>
          <div>
            <h2>Explore solar</h2>
            {offered.map((s) => (
              <Link key={s.value} href={s.path}>
                {s.label}
              </Link>
            ))}
            <Link href="/installation-process">How it works</Link>
            <Link href="/solar-savings-calculator">Savings calculator</Link>
            {locations.map((l) => (
              <Link key={l.slug} href={locationPath(l.slug)}>
                {l.city}
              </Link>
            ))}
          </div>
          <div>
            <h2>Company</h2>
            <Link href="/about">About us</Link>
            <Link href="/projects">Projects</Link>
            <Link href="/blog">Solar blog</Link>
            <Link href="/faqs">FAQs</Link>
          </div>
          <div>
            <h2>Get in touch</h2>
            <Link href="/contact#consultation">
              Free consultation <ArrowRight size={16} />
            </Link>
            <Link href="/contact#callback">Request a callback</Link>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} Secure Hind Pay</span>
          <Link href="/privacy-policy">Privacy Policy</Link>
          <Link href="/terms-and-conditions">Terms &amp; Conditions</Link>
          <button type="button" data-privacy-settings>
            Cookie settings
          </button>
        </div>
      </div>
    </footer>
  );
}
