"use client";
import { useEffect } from "react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import type { Project } from "@/lib/content";
import Link from "next/link";
const ProjectGrid = dynamic(() => import("./ProjectGrid"));
export function ScrollStory() {
  const path = usePathname();
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    let revert: undefined | (() => void);
    let disposed = false;
    async function mount() {
      revert?.();
      if (query.matches) return;
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([import("gsap"), import("gsap/ScrollTrigger")]);
      if (disposed || query.matches) return;
      gsap.registerPlugin(ScrollTrigger);
      const ctx = gsap.context(() => {
        const section = document.querySelector(".benefits");
        if (section)
          gsap.fromTo(
            ".benefit",
            { y: 22 },
            {
              y: 0,
              stagger: 0.09,
              duration: 0.78,
              ease: "power3.out",
              scrollTrigger: { trigger: section, start: "top 84%", once: true },
            },
          );
        document.querySelectorAll(".timeline li").forEach((li) => {
          gsap.fromTo(
            li.querySelector(".step-track"),
            { scaleY: 0 },
            {
              scaleY: 1,
              ease: "none",
              transformOrigin: "top",
              scrollTrigger: { trigger: li, start: "top 65%", end: "bottom 55%", scrub: 0.25 },
            },
          );
        });
      });
      revert = () => ctx.revert();
    }
    const target = document.querySelector(".benefits, .timeline");
    if (!target || !window.IntersectionObserver) return;
    const ob = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        ob.disconnect();
        void mount();
      }
    });
    ob.observe(target);
    query.addEventListener("change", mount);
    return () => {
      disposed = true;
      ob.disconnect();
      query.removeEventListener("change", mount);
      revert?.();
    };
  }, [path]);
  return null;
}

export function Gallery({ projects }: { projects: Project[] }) {
  if (!projects.length)
    return (
      <div className="notice">
        <p>[EDIT: verified project photos and details]</p>
        <Link className="text-link" href="/#roof">
          Explore the illustrated roof comparison
        </Link>
      </div>
    );
  return <ProjectGrid projects={projects} />;
}
