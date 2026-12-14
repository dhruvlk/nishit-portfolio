"use client";

import { useRef, type ElementType } from "react";
import { gsap, useGSAP, MOTION_OK } from "@/lib/gsap";
import { cn } from "@/lib/utils/cn";

/**
 * Words brighten one by one as the block scrolls through the viewport.
 * With reduced motion (or before JS) the text is simply fully visible.
 */
export function ScrubWords({
  text,
  as: Tag = "p",
  className,
  start = "top 80%",
  end = "bottom 45%",
  trigger,
  accent = [],
}: {
  text: string;
  as?: ElementType;
  className?: string;
  start?: string;
  end?: string;
  /** Scroll container to measure against (defaults to the text itself). */
  trigger?: string;
  /** Words (lowercase, punctuation stripped) to finish in the accent colour. */
  accent?: string[];
}) {
  const ref = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.fromTo(
          "[data-w]",
          { opacity: 0.14 },
          {
            opacity: 1,
            ease: "none",
            stagger: 0.08,
            scrollTrigger: { trigger: (trigger && document.querySelector(trigger)) || ref.current, start, end, scrub: true },
          },
        );
      });
    },
    { scope: ref },
  );
  const words = text.split(/\s+/).filter(Boolean);
  return (
    <Tag ref={ref} className={className}>
      {words.map((w, i) => (
        <span
          key={i}
          data-w
          className={cn("inline-block", accent.includes(w.toLowerCase().replace(/[^a-z]/g, "")) && "text-gold")}
        >
          {w}
          {i < words.length - 1 ? " " : ""}
        </span>
      ))}
    </Tag>
  );
}
