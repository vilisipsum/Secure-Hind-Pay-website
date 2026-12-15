"use client";
import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, ChevronDown, Menu, X } from "lucide-react";
import { Logo } from "./Logo";
import { offered } from "@/config/services.config";

const items = [
  { title: "Home", href: "/" },
  {
    title: "Solar Solutions",
    href: "/solar-solutions",
    links: [
      ...offered.map((s) => [s.label, s.path]),
      ["Compare system types", "/solar-solutions#compare"],
      ["Solar savings calculator", "/solar-savings-calculator"],
    ],
  },
  { title: "How It Works", href: "/installation-process" },
  { title: "Projects", href: "/projects" },
  {
    title: "Resources",
    href: "/blog",
    links: [
      ["Solar blog", "/blog"],
      ["FAQs & glossary", "/faqs"],
      ["Solar savings calculator", "/solar-savings-calculator"],
    ],
  },
  { title: "About Us", href: "/about" },
];
export function Header() {
  const path = usePathname();
  const [menu, setMenu] = useState(false),
    [drop, setDrop] = useState("");
  const header = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const close = () => {
    setDrop("");
    setMenu(false);
  };
  useEffect(() => {
    const outside = (e: Event) => {
      if (!header.current?.contains(e.target as Node)) close();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, []);
  return (
    <header
      ref={header}
      className={"mast " + (path === "/" ? "over-art " : "") + (menu ? "expanded" : "")}
      onKeyDown={(e) => {
        if (e.key !== "Escape") return;
        if (drop) {
          header.current?.querySelector<HTMLButtonElement>(".menu-trigger[aria-expanded=true]")?.focus();
          setDrop("");
        } else {
          close();
          toggle.current?.focus();
        }
      }}
      onClick={(e) => {
        if ((e.target as Element).closest("a")) close();
      }}
    >
      <div className="bound nav-shell">
        <Logo />
        <button
          className="mobile-trigger"
          ref={toggle}
          aria-label={menu ? "Close menu" : "Open menu"}
          aria-expanded={menu}
          aria-controls="navigation"
          onClick={() => {
            setDrop("");
            setMenu(!menu);
          }}
        >
          {menu ? <X /> : <Menu />}
        </button>
        <nav aria-label="Main" id="navigation" className="main-links">
          {items.map(({ href, title, links }) => {
            const opened = drop === title;
            return (
              <div
                key={title}
                className={"menu-item " + (path === href ? "current" : "")}
                onBlur={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget) && opened) setDrop("");
                }}
              >
                {links ? (
                  <button
                    className="menu-trigger"
                    aria-expanded={opened}
                    onClick={() => setDrop(opened ? "" : title)}
                  >
                    {title}
                    <ChevronDown size={15} />
                  </button>
                ) : (
                  <Link prefetch={false} aria-current={path === href ? "page" : undefined} href={href}>
                    {title}
                  </Link>
                )}
                {links && opened && (
                  <div className="subnav">
                    {links.map(([name, url]) => (
                      <Link key={url} href={url} prefetch={false}>
                        {name}
                        <ArrowUpRight size={16} />
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
          <Link className="mobile-contact" href="/contact">
            Get in Touch <ArrowUpRight size={18} />
          </Link>
        </nav>
        <Link className="btn gold top-contact" href="/contact">
          Get in Touch <ArrowUpRight size={19} />
        </Link>
      </div>
    </header>
  );
}
