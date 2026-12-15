"use client";
import { Component, useState, useEffect, useRef, type ReactNode } from "react";
import dynamic from "next/dynamic";
export type Time = "day" | "solar-house" | "night";
export const Scene = dynamic(() => import("./Scene"), { ssr: false, loading: () => null });
export class Boundary extends Component<{ children: ReactNode; failed: () => void }, { error: boolean }> {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  componentDidCatch() {
    this.props.failed();
  }
  render() {
    return this.state.error ? null : this.props.children;
  }
}
export function useScene() {
  const node = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);
  const [capable, setCapable] = useState(false);
  const [broken, setBroken] = useState(false);
  useEffect(() => {
    const el = node.current;
    const device = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
    if (
      !el ||
      broken ||
      !window.IntersectionObserver ||
      !window.WebGL2RenderingContext ||
      device.connection?.saveData ||
      (device.deviceMemory ?? 8) < 4 ||
      (device.hardwareConcurrency || 8) < 4
    )
      return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let tested = false;
    let visible = false;
    let timer = 0;
    const update = () => {
      clearTimeout(timer);
      if (motion.matches || !visible) {
        setActive(false);
        if (motion.matches) setCapable(false);
        return;
      }
      timer = window.setTimeout(
        () => {
          if (!tested) {
            const gl = document
              .createElement("canvas")
              .getContext("webgl2", { failIfMajorPerformanceCaveat: true });
            if (!gl) return;
            gl.getExtension("WEBGL_lose_context")?.loseContext();
            tested = true;
          }
          setCapable(true);
          setActive(true);
        },
        tested ? 0 : 1100,
      );
    };
    const watch = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    watch.observe(el);
    motion.addEventListener("change", update);
    return () => {
      clearTimeout(timer);
      watch.disconnect();
      motion.removeEventListener("change", update);
    };
  }, [broken]);
  return { node, capable: capable && !broken, active: active && !broken, fail: () => setBroken(true) };
}
