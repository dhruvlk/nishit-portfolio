"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { ExpertiseItem } from "@/types/content";
import { pad2 } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";

/** Hover, focus or tap a discipline to bring its description into the large panel. */
export function ExpertiseExplorer({ items }: { items: ExpertiseItem[] }) {
  const [active, setActive] = useState(0);
  if (items.length === 0) return null;
  const item = items[active];
  return (
    <section aria-labelledby="expertise-heading" className="bg-ink section-y">
      <div className="container-cinema">
        <p className="eyebrow mb-6">Expertise</p>
        <h2 id="expertise-heading" className="h-page mb-16 max-w-[14ch]">The craft, end to end.</h2>
        <div className="grid gap-12 lg:grid-cols-12">
          <ul className="lg:col-span-6">
            {items.map((it, i) => (
              <li key={it.title} className="border-t border-line last:border-b">
                <button
                  type="button"
                  onPointerEnter={(e) => e.pointerType === "mouse" && setActive(i)}
                  onFocus={() => setActive(i)}
                  onClick={() => setActive(i)}
                  aria-pressed={i === active}
                  className="group flex w-full items-baseline gap-6 py-4 text-left"
                >
                  <span className={cn("text-xs tabular-nums transition-colors", i === active ? "text-gold" : "text-mute")}>{pad2(i + 1)}</span>
                  <span className={cn("text-xl font-light tracking-tight transition-[color,transform] duration-500 md:text-2xl", i === active ? "translate-x-2 text-paper" : "text-paper/45 group-hover:text-paper/80")}>
                    {it.title}
                  </span>
                </button>
                {/* Small screens: description inline under the active item */}
                <AnimatePresence initial={false}>
                  {i === active && it.description && (
                    <motion.p initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden pb-4 pl-10 text-mute lg:hidden">
                      {it.description}
                    </motion.p>
                  )}
                </AnimatePresence>
              </li>
            ))}
          </ul>
          <div className="relative hidden lg:col-span-5 lg:col-start-8 lg:block" aria-live="polite">
            <div className="sticky top-32">
              <svg viewBox="0 0 200 200" className="mb-10 size-40 text-gold" aria-hidden>
                <circle cx="100" cy="100" r="96" fill="none" stroke="rgba(255,255,255,0.1)" />
                <motion.circle
                  key={active}
                  cx="100" cy="100" r="96" fill="none" stroke="currentColor" strokeWidth="1.5"
                  initial={{ pathLength: 0 }} animate={{ pathLength: (active + 1) / items.length }} transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
                  style={{ rotate: -90, transformOrigin: "50% 50%" }}
                />
                <text x="100" y="108" textAnchor="middle" className="fill-paper text-[28px] font-light">{pad2(active + 1)}</text>
              </svg>
              <AnimatePresence mode="wait">
                <motion.div key={item.title} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.4 }}>
                  <p className="text-4xl font-light leading-tight tracking-[-0.03em]">{item.title}</p>
                  {item.description && <p className="lead mt-5">{item.description}</p>}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
