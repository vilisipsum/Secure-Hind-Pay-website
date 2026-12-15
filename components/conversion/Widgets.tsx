"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { ArrowUpRight, Calculator, MessageCircleMore, Phone, X } from "lucide-react";
import {
  choiceKey,
  configureAnalytics,
  currentChoice,
  hasAnalytics,
  track,
  trackPage,
  type Choice,
} from "./analytics";
import { attribution, readSession, saveSession } from "./session";
import css from "./widgets.module.css";

const exitKey = "shp:exit:v1";

function number(value: string) {
  const digits = value.replace(/\D/g, "");
  return /^(91)?\d{10}$/.test(digits) ? "91" + digits.slice(-10) : "";
}

export function Widgets({ phone = "", whatsapp = "" }: { phone?: string; whatsapp?: string }) {
  const path = usePathname();
  const contact = path === "/contact";
  const [showBar, setShowBar] = useState(false);
  const [cookies, setCookies] = useState(false);
  const panel = useRef<HTMLElement>(null);
  const opener = useRef<HTMLElement>(null);
  const prompt = useRef<HTMLDialogElement>(null);
  const mobile = number(phone);
  const chat = number(whatsapp);
  const chatMessage = "Hello Secure Hind Pay, I’d like to discuss rooftop solar for my property.";

  useEffect(() => {
    const sync = () => {
      const choice = currentChoice();
      setCookies(hasAnalytics && !choice);
      configureAnalytics(choice);
      trackPage();
    };
    const click = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return;
      const el = event.target.closest<HTMLElement>("a, [data-privacy-settings], [data-event]");
      if (!el) return;
      if (el.hasAttribute("data-privacy-settings")) {
        opener.current = el;
        setCookies(true);
        requestAnimationFrame(() => panel.current?.focus());
      }
      if (el.dataset.event === "whatsapp_click" || el.getAttribute("href")?.startsWith("https://wa.me/"))
        track("whatsapp_click");
      else if (el.dataset.event === "call_click" || el.getAttribute("href")?.startsWith("tel:"))
        track("call_click");
    };
    const storage = (event: StorageEvent) => {
      if (event.key === choiceKey || event.key === null) sync();
    };
    const frame = requestAnimationFrame(sync);
    document.addEventListener("click", click, true);
    window.addEventListener("storage", storage);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("click", click, true);
      window.removeEventListener("storage", storage);
    };
  }, []);

  useEffect(() => {
    attribution();
    trackPage();
    const scroll = () => setShowBar(window.scrollY >= 320);
    const frame = requestAnimationFrame(scroll);
    window.addEventListener("scroll", scroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", scroll);
    };
  }, [path]);

  useEffect(() => {
    const dialog = prompt.current;
    if (!dialog || cookies || contact || path === "/solar-savings-calculator" || readSession(exitKey)) return;
    const desktop = window.matchMedia("(min-width: 1024px) and (hover: hover) and (pointer: fine)");
    const leave = (event: MouseEvent) => {
      if (event.clientY > 0 || event.relatedTarget || !desktop.matches || readSession(exitKey)) return;
      if (document.querySelector("#consultation, #callback, dialog[open], form:focus-within")) return;
      saveSession(exitKey, "shown");
      dialog.showModal();
    };
    const delay = window.setTimeout(() => document.addEventListener("mouseleave", leave), 18_000);
    return () => {
      window.clearTimeout(delay);
      document.removeEventListener("mouseleave", leave);
      if (dialog.open) dialog.close();
    };
  }, [path, contact, cookies]);

  function choose(value: Choice) {
    if (hasAnalytics) {
      try {
        window.localStorage.setItem(choiceKey, value);
      } catch {
        /* Applies for this page only. */
      }
      configureAnalytics(value);
      trackPage();
    }
    setCookies(false);
    opener.current?.focus();
    opener.current = null;
  }

  return (
    <div className={css.widgets}>
      {!cookies && (
        <>
          {showBar && !contact && (
            <nav className={css.bar} aria-label="Solar shortcuts">
              {mobile ? (
                <a href={"tel:+" + mobile}>
                  <Phone size={17} aria-hidden="true" />
                  Call us
                </a>
              ) : (
                <Link href="/contact#callback">
                  <Phone size={17} aria-hidden="true" />
                  Callback
                </Link>
              )}
              <Link href="/contact#consultation">
                Free consultation <ArrowUpRight size={17} aria-hidden="true" />
              </Link>
            </nav>
          )}
          {chat ? (
            <a
              className={css.chat}
              href={"https://wa.me/" + chat + "?text=" + encodeURIComponent(chatMessage)}
              aria-label="Chat on WhatsApp"
              title="Chat on WhatsApp"
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircleMore aria-hidden="true" size={25} />
            </a>
          ) : (
            !contact && (
              <Link
                className={css.chat}
                href="/contact"
                aria-label="Contact Secure Hind Pay"
                title="Get in touch"
              >
                <MessageCircleMore aria-hidden="true" size={25} />
              </Link>
            )
          )}
        </>
      )}

      {cookies && (
        <section aria-labelledby="cookies-title" className={css.cookies} ref={panel} tabIndex={-1}>
          <h2 id="cookies-title">Cookie settings</h2>
          <p>
            We save form drafts in this tab.{" "}
            {hasAnalytics
              ? "With your permission, Google Analytics uses cookies to measure visits and interactions. You can change this at any time."
              : "Optional analytics cookies are currently disabled."}{" "}
            <Link href="/privacy-policy">Privacy Policy</Link>
          </p>
          <div className={css.choices}>
            {hasAnalytics && (
              <button type="button" onClick={() => choose("granted")}>
                Allow analytics
              </button>
            )}
            <button type="button" onClick={() => choose("denied")}>
              {hasAnalytics ? "Decline" : "Close"}
            </button>
          </div>
        </section>
      )}

      <dialog ref={prompt} className={css.prompt} aria-labelledby="before-leaving">
        <button
          className={css.dismiss}
          type="button"
          aria-label="Close"
          onClick={() => prompt.current?.close()}
        >
          <X aria-hidden="true" size={21} />
        </button>
        <Calculator size={32} aria-hidden="true" />
        <h2 id="before-leaving">Curious about your roof?</h2>
        <p>Use your latest electricity bill to estimate a system size before speaking with us.</p>
        <Link href="/solar-savings-calculator" onClick={() => prompt.current?.close()}>
          Estimate my savings <ArrowUpRight size={18} aria-hidden="true" />
        </Link>
      </dialog>
    </div>
  );
}
