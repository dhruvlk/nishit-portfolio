"use client";

import Image from "next/image";
import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import type { MediaItem } from "@/types/content";
import { canOptimizeImage } from "@/lib/utils/media";

/**
 * Stills from the project. Desktop: a sticky horizontal film strip that scrolls
 * sideways as you scroll down. Touch, small screens and reduced motion: a stacked column.
 */
export function ProjectGallery({ items, title, exclude }: { items: MediaItem[]; title: string; exclude?: string | null }) {
  const stills = items.filter((m) => m.url !== exclude).slice(0, 8);
  return stills.length ? <Strip stills={stills} title={title} /> : null;
}

function Strip({ stills, title }: { stills: MediaItem[]; title: string }) {
  const root = useRef<HTMLElement>(null);
  const track = useRef<HTMLUListElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
        const el = track.current;
        if (!el || !root.current) return;
        const distance = () => Math.max(0, el.scrollWidth - window.innerWidth);
        root.current.style.height = `${window.innerHeight + distance()}px`;
        gsap.to(el, {
          x: () => -distance(),
          ease: "none",
          scrollTrigger: { trigger: root.current, start: "top top", end: "bottom bottom", scrub: 0.6, invalidateOnRefresh: true },
        });
        gsap.utils.toArray<HTMLElement>("[data-still]").forEach((s) =>
          gsap.fromTo(s, { scale: 1.2 }, { scale: 1, ease: "none", scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom top", scrub: true } }),
        );
        return () => {
          if (root.current) root.current.style.height = "";
        };
      });
    },
    { scope: root, dependencies: [stills.length] },
  );

  return (
    <section ref={root} aria-labelledby="gallery-heading" className="relative">
      <div className="lg:sticky lg:top-0 lg:flex lg:h-svh lg:flex-col lg:justify-center lg:overflow-hidden">
        <div className="container-cinema mb-8 flex items-end justify-between">
          <h2 id="gallery-heading" className="h-section">Frames</h2>
          <p className="hidden text-sm text-mute lg:block" data-cursor="drag">Scroll to pan →</p>
        </div>
        <ul ref={track} className="container-cinema flex flex-col gap-6 lg:w-max lg:max-w-none lg:flex-row lg:gap-8 lg:pr-[10vw]">
          {stills.map((m, i) => (
            <li key={`${m.url}-${i}`} className="lg:w-[min(58vw,1000px)]">
              <figure>
                <div className="relative aspect-[16/10] overflow-hidden bg-ink-2">
                  <div data-still className="absolute inset-0">
                    <Image src={m.url} alt={m.caption || `${title} — still ${i + 1}`} fill sizes="(min-width: 1024px) 58vw, 100vw" loading={i < 3 ? "eager" : "lazy"} className="object-cover" unoptimized={!canOptimizeImage(m.url)} />
                  </div>
                </div>
                <figcaption className="mt-3 flex justify-between text-xs text-mute">
                  <span>{m.caption}</span>
                  <span className="tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
