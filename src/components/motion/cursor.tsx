"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Two-part cursor (dot + lagging ring) for fine pointers. Elements opt in with
 * data-cursor="view|play|drag|enter|hide" (and optional data-cursor-label). The native
 * cursor stays visible on touch devices, with reduced motion, and over form fields.
 */
export function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const [label, setLabel] = useState("");
  const [mode, setMode] = useState("");
  const [on, setOn] = useState(false);

  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || reduced) return;
    const html = document.documentElement;
    html.classList.add("has-cursor");
    const id0 = requestAnimationFrame(() => setOn(true));
    const p = { x: innerWidth / 2, y: innerHeight / 2 };
    const r = { ...p };
    let raf = 0;
    let visible = false;
    const tick = () => {
      r.x += (p.x - r.x) * 0.18;
      r.y += (p.y - r.y) * 0.18;
      if (dot.current) dot.current.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`;
      if (ring.current) ring.current.style.transform = `translate3d(${r.x}px, ${r.y}px, 0)`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const move = (e: PointerEvent) => {
      p.x = e.clientX;
      p.y = e.clientY;
      if (!visible) {
        visible = true;
        html.classList.add("cursor-visible");
      }
      const t = (e.target as Element | null)?.closest<HTMLElement>("[data-cursor],a,button,input,textarea,select,label");
      const m = t?.dataset.cursor ?? (t ? (t.matches("input,textarea,select") ? "text" : "link") : "");
      setMode(m);
      setLabel(t?.dataset.cursorLabel ?? (m === "view" ? "View" : m === "play" ? "Play" : m === "drag" ? "Drag" : m === "enter" ? "Enter" : ""));
    };
    const leave = () => {
      visible = false;
      html.classList.remove("cursor-visible");
    };
    const reset = () => setMode("");
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("click", reset);
    document.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(id0);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("click", reset);
      document.removeEventListener("pointerleave", leave);
      html.classList.remove("has-cursor", "cursor-visible");
    };
  }, []);

  if (!on) return null;
  const big = mode === "view" || mode === "play" || mode === "drag" || mode === "enter";
  return (
    <div aria-hidden className="cursor-layer pointer-events-none fixed inset-0 z-[200]">
      <div ref={dot} className="absolute left-0 top-0">
        <span
          className={`block -translate-x-1/2 -translate-y-1/2 rounded-full bg-paper transition-[width,height,opacity] duration-300 ${
            big || mode === "hide" || mode === "text" ? "size-0 opacity-0" : "size-1.5"
          }`}
        />
      </div>
      <div ref={ring} className="absolute left-0 top-0">
        <span
          className={`flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border text-[10px] font-medium uppercase tracking-[0.18em] transition-all duration-500 ease-[var(--ease-out-expo)] ${
            big
              ? "size-20 border-transparent bg-paper text-ink"
              : mode === "link"
                ? "size-12 border-paper/70"
                : mode === "hide" || mode === "text"
                  ? "size-0 border-transparent"
                  : "size-8 border-paper/35"
          }`}
        >
          {big ? label : null}
        </span>
      </div>
    </div>
  );
}
