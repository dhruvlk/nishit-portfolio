"use client";

import { useRef } from "react";
import { gsap, useGSAP, MOTION_OK } from "@/lib/gsap";
import { TextReveal } from "@/components/animations/text-reveal";
import { VideoPlayer } from "@/components/common/video-player";
import type { Showreel } from "@/types/content";

/** The frame opens from a small inset window to full width as it scrolls in, then plays on demand. */
export function ShowreelSection({ showreel }: { showreel: Showreel }) {
  const root = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.fromTo(
          "[data-reel]",
          { clipPath: "inset(16% 20% 16% 20% round 28px)" },
          {
            clipPath: "inset(0% 0% 0% 0% round 0px)",
            ease: "none",
            scrollTrigger: { trigger: "[data-reel]", start: "top 90%", end: "center 55%", scrub: true },
          },
        );
      });
    },
    { scope: root },
  );
  return (
    <section id="showreel" ref={root} data-opaque aria-labelledby="showreel-heading" className="relative bg-ink section-y">
      <div className="container-cinema mb-14 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="eyebrow mb-6">( 06 ) — Showreel</p>
          <TextReveal as="h2" id="showreel-heading" mode="words" className="h-page max-w-[13ch]">
            Selected Moments. One Vision.
          </TextReveal>
        </div>
        {showreel.subtitle && <p className="lead max-w-sm md:text-right">{showreel.subtitle}</p>}
      </div>
      <div data-reel className="relative mx-auto aspect-video w-full max-w-[1600px] overflow-hidden bg-ink-2" data-cursor="play">
        <VideoPlayer source={showreel.video_source} url={showreel.video_url} poster={showreel.thumbnail_url} title={showreel.title || "Showreel"} className="size-full" />
      </div>
    </section>
  );
}
