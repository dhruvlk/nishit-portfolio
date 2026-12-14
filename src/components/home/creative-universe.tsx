"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ScrollTrigger, useGSAP } from "@/lib/gsap";
import type { ExpertiseItem } from "@/types/content";
import { pad2 } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";

const ease = [0.16, 1, 0.3, 1] as const;

/**
 * Environment 02 — Creative Universe. The camera flies through a helix of film frames
 * while the expertise (Admin → Profile) is presented one discipline at a time; a dial
 * traces overall progress. Every item stays reachable in the list on the side.
 */
export function CreativeUniverse({ items }: { items: ExpertiseItem[] }) {
  const root = useRef<HTMLElement>(null);
  const dial = useRef<SVGCircleElement>(null);
  const [active, setActive] = useState(0);
  const n = items.length;

  useGSAP(
    () => {
      if (!n) return;
      ScrollTrigger.create({
        trigger: root.current,
        start: "top top",
        end: "bottom bottom",
        onUpdate: (s) => {
          const i = Math.min(n - 1, Math.floor(s.progress * n));
          setActive((a) => (a === i ? a : i));
          if (dial.current) dial.current.style.strokeDashoffset = String(1 - s.progress);
        },
      });
    },
    { scope: root, dependencies: [n] },
  );

  if (!n) return null;
  const item = items[active];

  return (
    <section id="creative" ref={root} aria-labelledby="creative-heading" className="relative" style={{ height: `${Math.max(n, 4) * 45 + 60}vh` }}>
      <div className="sticky top-0 flex h-svh flex-col justify-between overflow-hidden pb-8 pt-24 md:pb-12 md:pt-28">
        <div className="container-cinema flex items-start justify-between gap-6">
          <div>
            <p className="eyebrow mb-4">( 05 ) — Creative Universe</p>
            <h2 id="creative-heading" className="h-section max-w-[14ch]">The craft, end to end.</h2>
          </div>
          <div className="relative hidden size-24 sm:block" aria-hidden>
            <svg viewBox="0 0 100 100" className="size-full -rotate-90">
              <circle cx="50" cy="50" r="46" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
              <circle ref={dial} cx="50" cy="50" r="46" fill="none" stroke="#c6a16b" strokeWidth="1.5" pathLength={1} strokeDasharray="1" strokeDashoffset="1" />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center text-sm tabular-nums">
              {pad2(active + 1)}<span className="text-mute">/{pad2(n)}</span>
            </span>
          </div>
        </div>

        <div className="container-cinema grid items-end gap-10 lg:grid-cols-12">
          <div className="min-h-[14rem] lg:col-span-8" aria-live="polite">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={item.title} initial="in" animate="show" exit="out">
                <h3 className="overflow-hidden text-[clamp(2.8rem,8vw,8rem)] font-light leading-[0.95] tracking-[-0.055em] [text-shadow:0_2px_40px_rgba(0,0,0,0.7)]">
                  {item.title.split(" ").map((w, i) => (
                    <span key={i} className="inline-block overflow-hidden pb-[0.05em] align-bottom">
                      <motion.span
                        className="inline-block"
                        variants={{ in: { y: "105%" }, show: { y: "0%", transition: { duration: 0.8, ease, delay: i * 0.06 } }, out: { y: "-105%", transition: { duration: 0.35, ease: [0.7, 0, 0.84, 0] } } }}
                      >
                        {w}&nbsp;
                      </motion.span>
                    </span>
                  ))}
                </h3>
                {item.description && (
                  <motion.p
                    className="lead mt-5 max-w-md !text-paper/75"
                    variants={{ in: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0, transition: { duration: 0.6, delay: 0.2 } }, out: { opacity: 0, transition: { duration: 0.2 } } }}
                  >
                    {item.description}
                  </motion.p>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
          <ul className="hidden columns-2 gap-x-6 text-sm lg:col-span-4 lg:block">
            {items.map((it, i) => (
              <li key={it.title} className={cn("break-inside-avoid py-1 transition-colors duration-300", i === active ? "text-paper" : "text-mute")}>
                {it.title}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
