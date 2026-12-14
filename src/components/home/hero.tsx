"use client";

import Image from "next/image";
import { useRef } from "react";
import { gsap, useGSAP, MOTION_OK } from "@/lib/gsap";
import { useWorldState } from "@/lib/world/store";
import { MagneticLink } from "@/components/motion/magnetic";
import { Scramble } from "@/components/motion/scramble";
import { canOptimizeImage } from "@/lib/utils/media";

type Props = {
  name: string;
  label: string;
  heading: string;
  description: string;
  posterUrl: string | null;
};

const ROLES = ["Film", "Editing", "Production", "Story"];

/**
 * Environment 01 — the lens. The 3D world sits behind this transparent section; the
 * typography plays its entrance once the intro is done and drifts away as you scroll
 * into the lens. Content is visible in the server HTML (animations only start on the client).
 */
export function Hero({ name, label, heading, description, posterUrl }: Props) {
  const root = useRef<HTMLElement>(null);
  const introDone = useWorldState((s) => s.introDone);
  const status = useWorldState((s) => s.status);
  const lines = heading.split(/\n+/).filter(Boolean);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        if (introDone) {
          gsap
            .timeline({ defaults: { ease: "expo.out" } })
            .fromTo("[data-hero-char]", { yPercent: 110 }, { yPercent: 0, duration: 1.4, stagger: 0.022 }, 0.15)
            .fromTo("[data-hero-fade]", { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 1.2, stagger: 0.09 }, 0.6)
            .fromTo("[data-hero-rule]", { scaleX: 0 }, { scaleX: 1, duration: 1.6, ease: "expo.inOut" }, 0.4);
        }
        gsap.to("[data-hero-type]", {
          yPercent: -18,
          opacity: 0,
          ease: "none",
          scrollTrigger: { trigger: root.current, start: "top top", end: "70% top", scrub: true },
        });
      });
    },
    { scope: root, dependencies: [introDone], revertOnUpdate: true },
  );

  return (
    <section id="hero" ref={root} aria-labelledby="hero-heading" className="relative flex h-[100svh] min-h-[620px] items-end">
      {status === "fallback" && posterUrl && (
        <div className="absolute inset-0 -z-10">
          <Image src={posterUrl} alt="" fill priority sizes="100vw" className="object-cover opacity-40" unoptimized={!canOptimizeImage(posterUrl)} />
        </div>
      )}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-ink/90 via-ink/40 to-transparent" aria-hidden />

      <div data-hero-type className="container-cinema relative pb-12 sm:pb-16">
        <div data-hero-fade className="mb-8 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs uppercase tracking-[0.22em]">
          {name && <span>{name}</span>}
          <span aria-hidden className="h-px w-8 bg-gold" />
          <span className="text-paper/60">{label}</span>
        </div>

        <h1 id="hero-heading" aria-label={lines.join(" ")} className="h-display">
          {lines.map((line, i) => (
            <span key={i} aria-hidden className={`block overflow-hidden pb-[0.06em] ${i % 2 ? "text-paper/45 sm:pl-[6vw]" : ""}`}>
              {line.split(" ").map((word, w) => (
                <span key={w} className="inline-block whitespace-nowrap">
                  {Array.from(word).map((c, k) => (
                    <span key={k} data-hero-char className="inline-block will-change-transform">
                      {c}
                    </span>
                  ))}
                  {"\u00a0"}
                </span>
              ))}
            </span>
          ))}
        </h1>

        <span data-hero-rule className="mt-10 block h-px w-full origin-left bg-line" aria-hidden />

        <div className="mt-8 grid gap-8 md:grid-cols-12 md:items-end">
          <p data-hero-fade className="lead max-w-md !text-paper/70 md:col-span-5">
            {description}
          </p>
          <div data-hero-fade className="flex flex-wrap items-center gap-3 md:col-span-7 md:justify-end">
            <MagneticLink href="/#universe">Explore Selected Work</MagneticLink>
            <MagneticLink href="/contact" variant="ghost">
              Get In Touch
            </MagneticLink>
          </div>
        </div>

        <div data-hero-fade className="mt-10 flex items-center justify-between text-xs uppercase tracking-[0.2em] text-mute">
          <span className="flex items-center gap-3">
            <span className="relative block h-8 w-px overflow-hidden bg-line">
              <span className="absolute inset-x-0 top-0 h-1/2 animate-[scrollcue_2s_ease-in-out_infinite] bg-paper motion-reduce:animate-none" />
            </span>
            Scroll to enter the lens
          </span>
          <span className="hidden sm:inline">
            <Scramble words={ROLES} className="text-paper/80" /> — Cinematic storytelling
          </span>
        </div>
      </div>
    </section>
  );
}
