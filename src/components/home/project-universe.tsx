"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { ScrollTrigger, useGSAP } from "@/lib/gsap";
import { getLenis } from "@/lib/smooth-scroll";
import { getWorldState, useWorldState, withWorld } from "@/lib/world/store";
import type { Project } from "@/types/content";
import { canOptimizeImage } from "@/lib/utils/media";
import { pad2 } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";

const ease = [0.16, 1, 0.3, 1] as const;

/**
 * Environment 03 — Project Universe. A sticky chapter: scrolling turns the ring of
 * curved 3D screens so each project faces the camera. The DOM overlay carries the
 * title, meta and link (so everything stays accessible and crawlable); screens are
 * also clickable in 3D. Without WebGL the active project's still is shown instead.
 */
export function ProjectUniverse({ projects }: { projects: Project[] }) {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const status = useWorldState((s) => s.status);
  const router = useRouter();
  const n = projects.length;

  useGSAP(
    () => {
      if (!n) return;
      ScrollTrigger.create({
        trigger: root.current,
        start: "top top",
        end: "bottom bottom",
        onUpdate: (s) => {
          const f = s.progress * (n - 1);
          getWorldState().world?.setRing(f);
          setActive((a) => (Math.round(f) === a ? a : Math.round(f)));
        },
      });
    },
    { scope: root, dependencies: [n] },
  );

  // 3D picking: hover a screen to highlight it, click to open the project.
  useEffect(
    () =>
      withWorld((world) => {
        let hover = -1;
        const section = root.current;
        const ndc = (e: PointerEvent) => [(e.clientX / innerWidth) * 2 - 1, -((e.clientY / innerHeight) * 2 - 1)] as const;
        const inside = () => {
          const r = section?.getBoundingClientRect();
          return Boolean(r && r.top <= 1 && r.bottom >= innerHeight - 1);
        };
        const move = (e: PointerEvent) => {
          const i = inside() && !(e.target as Element).closest("a,button") ? world.pick(...ndc(e)) : -1;
          if (i !== hover) {
            hover = i;
            world.setHover(i);
            document.documentElement.dataset.worldHover = i >= 0 ? "1" : "";
            const stage = section?.querySelector<HTMLElement>("[data-stage]");
            if (stage) stage.dataset.cursor = i >= 0 ? "view" : "";
          }
        };
        const click = (e: MouseEvent) => {
          if (hover < 0 || (e.target as Element).closest("a,button")) return;
          const p = projects[hover];
          if (p) router.push(`/work/${p.slug}`);
        };
        window.addEventListener("pointermove", move, { passive: true });
        window.addEventListener("click", click);
        return () => {
          window.removeEventListener("pointermove", move);
          window.removeEventListener("click", click);
          world.setHover(-1);
        };
      }),
    [projects, router],
  );

  const jump = (i: number) => {
    const el = root.current;
    if (!el || n < 2) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const y = top + (i / (n - 1)) * (el.offsetHeight - window.innerHeight);
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(y, { duration: 1.4 });
    else window.scrollTo({ top: y, behavior: "smooth" });
  };

  if (!n) return null;
  const p = projects[active];

  return (
    <section id="universe" ref={root} aria-labelledby="universe-heading" className="relative" style={{ height: `${Math.max(n, 2) * 85 + 30}vh` }}>
      <div data-stage className="sticky top-0 flex h-svh flex-col justify-between overflow-hidden pb-8 pt-24 md:pb-12 md:pt-28">
        {status === "fallback" && (
          <AnimatePresence>
            <motion.div key={p.id} className="absolute inset-0 -z-10" initial={{ opacity: 0 }} animate={{ opacity: 0.55 }} exit={{ opacity: 0 }} transition={{ duration: 0.8 }}>
              {p.thumbnail_url && <Image src={p.thumbnail_url} alt="" fill sizes="100vw" className="object-cover" unoptimized={!canOptimizeImage(p.thumbnail_url)} />}
            </motion.div>
          </AnimatePresence>
        )}

        <div className="container-cinema flex items-start justify-between gap-6">
          <div>
            <p className="eyebrow mb-4">( 02 ) — Project Universe</p>
            <h2 id="universe-heading" className="h-section">Selected Work</h2>
          </div>
          <Link href="/work" className="link-underline -my-3 hidden items-center gap-2 py-3 text-sm sm:inline-flex">
            View All Projects <ArrowRight className="size-3.5" aria-hidden />
          </Link>
        </div>

        <div className="container-cinema grid items-end gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="mb-5 flex items-center gap-4 text-sm tabular-nums text-mute">
              <span className="text-paper">{pad2(active + 1)}</span>
              <span className="relative block h-px w-24 bg-line">
                <span className="absolute inset-y-0 left-0 bg-gold transition-[width] duration-500" style={{ width: `${((active + 1) / n) * 100}%` }} />
              </span>
              <span>{pad2(n)}</span>
            </div>
            <div className="relative overflow-hidden">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={p.id} initial={{ y: "100%" }} animate={{ y: "0%" }} exit={{ y: "-100%" }} transition={{ duration: 0.6, ease }}>
                  <Link href={`/work/${p.slug}`} className="group block" data-cursor="view">
                    <h3 className="text-[clamp(2.4rem,6.5vw,6.5rem)] font-light leading-[0.98] tracking-[-0.05em] [text-shadow:0_2px_30px_rgba(0,0,0,0.6)]">
                      {p.title}
                    </h3>
                    <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-paper/70">
                      {[p.category?.name, p.production_year].filter(Boolean).join(" · ")}
                      {p.is_demo && <span className="text-xs text-mute">Sample project</span>}
                      <span className="inline-flex items-center gap-2 text-paper transition-transform duration-500 group-hover:translate-x-1">
                        Open project <ArrowRight className="size-3.5" aria-hidden />
                      </span>
                    </p>
                  </Link>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          <ol className="hidden flex-col items-end gap-1 lg:col-span-4 lg:col-start-9 lg:flex" aria-label="Projects">
            {projects.map((proj, i) => (
              <li key={proj.id}>
                <button
                  type="button"
                  onClick={() => jump(i)}
                  aria-current={i === active ? "true" : undefined}
                  className={cn(
                    "flex items-center gap-3 py-1 text-sm transition-colors duration-300",
                    i === active ? "text-paper" : "text-mute hover:text-paper",
                  )}
                >
                  {proj.title}
                  <span className={cn("block h-px bg-current transition-[width] duration-500", i === active ? "w-8" : "w-3")} />
                </button>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
