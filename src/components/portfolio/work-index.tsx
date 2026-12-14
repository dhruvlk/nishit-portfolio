"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { LayoutGroup, motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { gsap, useGSAP, MOTION_OK, ScrollTrigger } from "@/lib/gsap";
import type { Category, Project } from "@/types/content";
import { canOptimizeImage } from "@/lib/utils/media";
import { resolveVideo } from "@/lib/utils/video";
import { pad2 } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";

/**
 * Work index. Desktop: an editorial list of large titles; a floating preview window
 * follows the pointer, skews with its velocity and plays the project's muted preview.
 * Touch / small screens: each entry shows its large still inline.
 */
export function WorkIndex({ projects, categories }: { projects: Project[]; categories: Category[] }) {
  const root = useRef<HTMLDivElement>(null);
  const preview = useRef<HTMLDivElement>(null);
  const [filter, setFilter] = useState("all");
  const [hover, setHover] = useState<number | null>(null);

  useEffect(() => {
    const c = new URLSearchParams(window.location.search).get("category");
    if (c) {
      const id = requestAnimationFrame(() => setFilter(c));
      return () => cancelAnimationFrame(id);
    }
  }, []);

  const used = useMemo(() => {
    const slugs = new Set(projects.map((p) => p.category?.slug).filter(Boolean));
    return categories.filter((c) => slugs.has(c.slug));
  }, [projects, categories]);
  const visible = useMemo(() => (filter === "all" ? projects : projects.filter((p) => p.category?.slug === filter)), [filter, projects]);

  const choose = (slug: string) => {
    setFilter(slug);
    const url = new URL(window.location.href);
    if (slug === "all") url.searchParams.delete("category");
    else url.searchParams.set("category", slug);
    window.history.replaceState(null, "", url);
  };

  // Floating preview follows the pointer with inertia; velocity drives a subtle skew/rotation.
  useEffect(() => {
    const el = preview.current;
    if (!el || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const target = { x: innerWidth / 2, y: innerHeight / 2 };
    const pos = { ...target };
    let raf = 0;
    const tick = () => {
      const dx = target.x - pos.x;
      pos.x += dx * (reduced ? 1 : 0.12);
      pos.y += (target.y - pos.y) * (reduced ? 1 : 0.12);
      const skew = reduced ? 0 : gsap.utils.clamp(-14, 14, dx * 0.06);
      el.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0) translate(-50%, -50%) rotate(${skew * 0.4}deg) skewX(${-skew * 0.5}deg)`;
      raf = requestAnimationFrame(tick);
    };
    const move = (e: PointerEvent) => {
      target.x = e.clientX;
      target.y = e.clientY;
    };
    raf = requestAnimationFrame(tick);
    window.addEventListener("pointermove", move, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", move);
    };
  }, []);

  // Play the hovered project's preview clip.
  useEffect(() => {
    const vids = preview.current?.querySelectorAll("video");
    vids?.forEach((v, i) => {
      if (i === hover) void v.play().catch(() => undefined);
      else v.pause();
    });
  }, [hover]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        ScrollTrigger.batch("[data-row]", {
          start: "top 92%",
          once: true,
          onEnter: (els) => gsap.fromTo(els, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 1.1, ease: "power3.out", stagger: 0.08 }),
        });
        gsap.fromTo("[data-row-line]", { scaleX: 0 }, { scaleX: 1, duration: 1.4, ease: "expo.inOut", stagger: 0.06, scrollTrigger: { trigger: root.current, start: "top 85%", once: true } });
      });
    },
    { scope: root, dependencies: [filter], revertOnUpdate: true },
  );

  const chips = [{ slug: "all", name: "All" }, ...used.map((c) => ({ slug: c.slug, name: c.name }))];

  return (
    <div ref={root} className="container-cinema pb-28 lg:pb-40">
      {used.length > 1 && (
        <nav aria-label="Filter projects by category" className="-mx-1 mb-12 overflow-x-auto px-1 [scrollbar-width:none]">
          <LayoutGroup id="filters">
            <ul className="flex w-max gap-7 border-b border-line">
              {chips.map((c) => {
                const active = filter === c.slug;
                return (
                  <li key={c.slug}>
                    <button type="button" onClick={() => choose(c.slug)} aria-pressed={active} className={cn("relative pb-4 pt-2 text-sm transition-colors duration-300", active ? "text-paper" : "text-mute hover:text-paper")}>
                      {c.name}
                      {active && <motion.span layoutId="filter-rule" className="absolute inset-x-0 -bottom-px h-px bg-gold" transition={{ type: "spring", stiffness: 420, damping: 38 }} />}
                    </button>
                  </li>
                );
              })}
            </ul>
          </LayoutGroup>
        </nav>
      )}

      <h2 className="sr-only">{filter === "all" ? "All projects" : "Filtered projects"}</h2>
      {visible.length === 0 ? (
        <p className="border-t border-line py-20 text-mute">{projects.length === 0 ? "Projects will appear here once published." : "No projects in this category yet."}</p>
      ) : (
        <ul onPointerLeave={() => setHover(null)}>
          {visible.map((p, i) => (
            <li key={p.id} data-row className="relative">
              <span data-row-line className="absolute inset-x-0 top-0 h-px origin-left bg-line" aria-hidden />
              <Link
                href={`/work/${p.slug}`}
                data-cursor="view"
                onPointerEnter={() => setHover(projects.indexOf(p))}
                onFocus={() => setHover(projects.indexOf(p))}
                onBlur={() => setHover(null)}
                className="group grid gap-5 py-8 md:grid-cols-12 md:items-baseline md:gap-6 md:py-10"
              >
                {p.thumbnail_url && (
                  <div className="relative aspect-[16/10] overflow-hidden bg-ink-2 md:hidden">
                    <Image src={p.thumbnail_url} alt={`${p.title} — still`} fill sizes="100vw" className="object-cover" unoptimized={!canOptimizeImage(p.thumbnail_url)} />
                  </div>
                )}
                <span className="hidden text-sm tabular-nums text-mute md:col-span-1 md:block">{pad2(i + 1)}</span>
                <h3
                  className={cn(
                    "text-[clamp(2.2rem,6vw,5.75rem)] font-light leading-[0.98] tracking-[-0.05em] transition-[color,transform] duration-700 ease-[var(--ease-out-expo)] md:col-span-7",
                    hover !== null && hover !== projects.indexOf(p) ? "md:text-paper/25" : "text-paper",
                    "md:group-hover:translate-x-4",
                  )}
                >
                  {p.title}
                </h3>
                <span className="flex items-center justify-between gap-4 text-sm text-mute md:col-span-4 md:justify-end">
                  <span>
                    {[p.category?.name, p.production_year].filter(Boolean).join(" · ")}
                    {p.is_demo && <span className="ml-3 text-xs text-mute/60">Sample</span>}
                  </span>
                  <ArrowUpRight className="size-5 text-paper transition-transform duration-500 group-hover:-translate-y-1 group-hover:translate-x-1" aria-hidden />
                </span>
              </Link>
            </li>
          ))}
          <li className="h-px bg-line" aria-hidden />
        </ul>
      )}

      {/* Floating preview (desktop, decorative: the links above carry the content) */}
      <div
        ref={preview}
        aria-hidden
        className={cn(
          "pointer-events-none fixed left-0 top-0 z-40 hidden aspect-[16/10] w-[min(30vw,460px)] overflow-hidden transition-[clip-path,opacity] duration-700 ease-[var(--ease-out-expo)] md:block",
          hover === null ? "opacity-0 [clip-path:inset(50%_50%_50%_50%)]" : "opacity-100 [clip-path:inset(0%_0%_0%_0%)]",
        )}
      >
        {projects.map((p, i) => {
          const clip = p.preview_url ?? (resolveVideo(p.video_source, p.video_url).kind === "file" ? p.video_url : null);
          return (
            <div key={p.id} className={cn("absolute inset-0 transition-opacity duration-500", hover === i ? "opacity-100" : "opacity-0")}>
              {p.thumbnail_url && <Image src={p.thumbnail_url} alt="" fill sizes="460px" className="scale-110 object-cover" unoptimized={!canOptimizeImage(p.thumbnail_url)} />}
              {clip && <video src={clip} muted loop playsInline preload="none" className="absolute inset-0 size-full object-cover" />}
            </div>
          );
        })}
      </div>
    </div>
  );
}
