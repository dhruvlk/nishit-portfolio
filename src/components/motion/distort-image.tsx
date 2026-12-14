"use client";

import Image from "next/image";
import { useId, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { canOptimizeImage } from "@/lib/utils/media";
import { cn } from "@/lib/utils/cn";

/**
 * Image with a liquid displacement on hover: an SVG turbulence field whose strength
 * GSAP animates in and out. The filter is only attached while hovering, so it costs
 * nothing at rest.
 */
export function DistortImage({
  src,
  alt,
  sizes,
  className,
  priority,
}: {
  src: string;
  alt: string;
  sizes: string;
  className?: string;
  priority?: boolean;
}) {
  const id = useId().replace(/:/g, "");
  const disp = useRef<SVGFEDisplacementMapElement>(null);
  const turb = useRef<SVGFETurbulenceElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const tween = useRef<gsap.core.Tween | null>(null);

  const enter = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (wrap.current) wrap.current.style.filter = `url(#d-${id})`;
    tween.current?.kill();
    const o = { s: 0, f: 0.012 };
    tween.current = gsap.to(o, {
      s: 38,
      f: 0.02,
      duration: 0.9,
      ease: "expo.out",
      onUpdate: () => {
        disp.current?.setAttribute("scale", String(o.s));
        turb.current?.setAttribute("baseFrequency", `${o.f} ${o.f * 1.6}`);
      },
      onComplete: () => {
        gsap.to(o, {
          s: 0,
          duration: 1.2,
          ease: "power3.out",
          onUpdate: () => disp.current?.setAttribute("scale", String(o.s)),
          onComplete: () => {
            if (wrap.current) wrap.current.style.filter = "";
          },
        });
      },
    });
  };

  return (
    <div className={cn("relative overflow-hidden", className)} onPointerEnter={enter}>
      <svg aria-hidden className="absolute size-0">
        <filter id={`d-${id}`}>
          <feTurbulence ref={turb} type="fractalNoise" baseFrequency="0.012 0.02" numOctaves="2" seed="3" />
          <feDisplacementMap ref={disp} in="SourceGraphic" scale="0" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
      <div ref={wrap} data-media className="absolute inset-[-3%]">
        <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className="object-cover" unoptimized={!canOptimizeImage(src)} />
      </div>
    </div>
  );
}
