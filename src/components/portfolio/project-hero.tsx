"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { gsap, useGSAP, MOTION_OK } from "@/lib/gsap";
import { canOptimizeImage } from "@/lib/utils/media";

/**
 * Full-bleed opening shot for a project: the still opens from a letterbox, the title
 * rises letter by letter, and the image drifts as you scroll away. The dominant
 * colour of the still is sampled and set as --accent on the article, giving every
 * project its own tint.
 */
export function ProjectHero({
  title,
  meta,
  demo,
  image,
}: {
  title: string;
  meta: string;
  demo: boolean;
  image: string | null;
}) {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!image) return;
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const c = document.createElement("canvas");
        c.width = c.height = 24;
        const ctx = c.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, 24, 24);
        const d = ctx.getImageData(0, 0, 24, 24).data;
        let r = 0, g = 0, b = 0, w = 0;
        for (let i = 0; i < d.length; i += 4) {
          const max = Math.max(d[i], d[i + 1], d[i + 2]);
          const min = Math.min(d[i], d[i + 1], d[i + 2]);
          const weight = (max - min) / 255 + 0.02; // favour saturated pixels
          r += d[i] * weight; g += d[i + 1] * weight; b += d[i + 2] * weight; w += weight;
        }
        const article = root.current?.closest("article");
        article?.style.setProperty("--accent", `rgb(${Math.round(r / w)} ${Math.round(g / w)} ${Math.round(b / w)})`);
      } catch {
        /* cross-origin image without CORS: keep the default accent */
      }
    };
    img.src = image;
  }, [image]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap
          .timeline({ defaults: { ease: "expo.out" } })
          .fromTo("[data-ph-frame]", { clipPath: "inset(22% 8% 22% 8%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.8, ease: "expo.inOut" }, 0)
          .fromTo("[data-ph-img]", { scale: 1.25 }, { scale: 1.06, duration: 2.4 }, 0)
          .fromTo("[data-ph-char]", { yPercent: 110 }, { yPercent: 0, duration: 1.3, stagger: 0.025 }, 0.7)
          .fromTo("[data-ph-fade]", { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 1, stagger: 0.1 }, 1.1);
        gsap.to("[data-ph-img]", { yPercent: 12, ease: "none", scrollTrigger: { trigger: root.current, start: "top top", end: "bottom top", scrub: true } });
        gsap.to("[data-ph-type]", { yPercent: -30, opacity: 0, ease: "none", scrollTrigger: { trigger: root.current, start: "top top", end: "80% top", scrub: true } });
      });
    },
    { scope: root },
  );

  return (
    <header ref={root} className="relative h-[100svh] min-h-[560px] overflow-hidden">
      <div data-ph-frame className="absolute inset-0 bg-ink-2">
        {image && (
          <div data-ph-img className="absolute inset-0">
            <Image src={image} alt="" fill priority sizes="100vw" className="object-cover" unoptimized={!canOptimizeImage(image)} />
          </div>
        )}
        <div className="absolute inset-0 bg-linear-to-t from-ink via-ink/30 to-ink/40" />
        <div className="absolute inset-0 opacity-40 mix-blend-soft-light [background:radial-gradient(ellipse_at_70%_30%,var(--accent),transparent_60%)]" />
      </div>
      <div data-ph-type className="container-cinema relative flex h-full flex-col justify-end pb-14 md:pb-20">
        <div data-ph-fade className="mb-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-paper/75">
          <span>{meta}</span>
          {demo && (
            <span className="flex items-center gap-2 text-xs text-paper/60">
              <span className="size-1 rounded-full bg-gold" aria-hidden />
              Sample project · royalty-free footage, not client work
            </span>
          )}
        </div>
        <h1 aria-label={title} className="h-display max-w-[14ch]">
          {title.split(" ").map((word, wi) => (
            <span key={wi} aria-hidden className="inline-block overflow-hidden pb-[0.06em] align-bottom">
              {Array.from(word).map((c, i) => (
                <span key={i} data-ph-char className="inline-block">
                  {c}
                </span>
              ))}
              &nbsp;
            </span>
          ))}
        </h1>
        <div data-ph-fade className="mt-10 flex items-center gap-3 text-xs uppercase tracking-[0.2em] text-mute">
          <span className="block h-px w-10 bg-[var(--accent)]" /> Scroll to watch
        </div>
      </div>
    </header>
  );
}
