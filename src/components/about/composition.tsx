"use client";

import { useRef } from "react";
import { gsap, useGSAP, MOTION_OK } from "@/lib/gsap";
import { DistortImage } from "@/components/motion/distort-image";
import type { MediaItem } from "@/types/content";

const LAYOUT = [
  { cls: "left-0 top-[6%] w-[58%] aspect-[16/10]", depth: 20 },
  { cls: "right-0 top-0 w-[34%] aspect-[4/5]", depth: 60 },
  { cls: "bottom-0 left-[30%] w-[40%] aspect-[4/3]", depth: 100 },
];

/**
 * Layered behind-the-scenes composition: three stills at different depths that tilt
 * in 3D toward the pointer and separate as you scroll (each layer has its own speed).
 */
export function AboutComposition({ images }: { images: MediaItem[] }) {
  return images.length ? <Stack layers={images.slice(0, 3)} /> : null;
}

function Stack({ layers }: { layers: MediaItem[] }) {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.utils.toArray<HTMLElement>("[data-layer]").forEach((el, i) => {
          gsap.fromTo(el, { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.6, ease: "expo.inOut", delay: i * 0.15, scrollTrigger: { trigger: root.current, start: "top 75%", once: true } });
          gsap.fromTo(el, { yPercent: 10 + i * 12 }, { yPercent: -(10 + i * 12), ease: "none", scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom top", scrub: true } });
        });
        const s = stage.current;
        if (!s || !window.matchMedia("(hover: hover)").matches) return;
        const rx = gsap.quickTo(s, "rotationX", { duration: 1.2, ease: "power3.out" });
        const ry = gsap.quickTo(s, "rotationY", { duration: 1.2, ease: "power3.out" });
        const move = (e: PointerEvent) => {
          const r = s.getBoundingClientRect();
          ry(((e.clientX - r.left) / r.width - 0.5) * 10);
          rx(-((e.clientY - r.top) / r.height - 0.5) * 8);
        };
        const leave = () => {
          rx(0);
          ry(0);
        };
        root.current?.addEventListener("pointermove", move);
        root.current?.addEventListener("pointerleave", leave);
        return () => {
          root.current?.removeEventListener("pointermove", move);
          root.current?.removeEventListener("pointerleave", leave);
        };
      });
    },
    { scope: root },
  );

  return (
    <div ref={root} className="container-cinema [perspective:1400px]">
      <div ref={stage} className="relative h-[clamp(360px,62vw,820px)] [transform-style:preserve-3d]">
        {layers.map((m, i) => (
          <figure key={m.url + i} className={`absolute ${LAYOUT[i].cls}`} style={{ transform: `translateZ(${LAYOUT[i].depth}px)` }}>
            <div data-layer className="size-full">
              <DistortImage src={m.url} alt={m.caption || "Behind the scenes"} sizes="(min-width: 1024px) 50vw, 90vw" className="size-full bg-ink-2" priority={i === 0} />
            </div>
            {m.caption && <figcaption className="mt-2 text-[11px] text-mute">{m.caption}</figcaption>}
          </figure>
        ))}
      </div>
    </div>
  );
}
