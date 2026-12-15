"use client";
import Image from "next/image";
import { motion, MotionConfig } from "framer-motion";
import { useState } from "react";
import type { Project } from "@/lib/content";
export default function ProjectGrid({ projects }: { projects: Project[] }) {
  const [filter, setFilter] = useState("");
  const list = projects.filter((p) => !filter || p.category === filter);
  return (
    <MotionConfig reducedMotion="user">
      <div className="filters" role="group" aria-label="Project category">
        {["", ...new Set(projects.map((p) => p.category))].map((c) => (
          <button key={c} aria-pressed={filter === c} onClick={() => setFilter(c)}>
            {c || "All projects"}
          </button>
        ))}
      </div>
      <div className="gallery" aria-live="polite">
        {list.map((p) => (
          <motion.article key={p.id} initial={{ y: 8 }} animate={{ y: 0 }} transition={{ duration: 0.25 }}>
            <Image
              src={p.image_url}
              alt={p.alt}
              width={720}
              height={480}
              sizes="(max-width:760px) 100vw, 35vw"
            />
            <h3>{p.title}</h3>
            <strong>
              {[p.category, p.location, p.capacity_kw && p.capacity_kw + " kW"].filter(Boolean).join(" · ")}
            </strong>
            <p>{p.description}</p>
          </motion.article>
        ))}
      </div>
    </MotionConfig>
  );
}
