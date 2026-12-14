"use client";

import { useRef } from "react";
import { gsap, useGSAP, MOTION_OK, ScrollTrigger } from "@/lib/gsap";
import type { WorkflowStep } from "@/types/content";
import { pad2 } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";

/**
 * Animated timeline of the editing & production process (the workflow steps managed
 * in Admin → Profile). An SVG path draws itself as you scroll and each milestone
 * lights up when the line reaches it.
 */
export function Journey(props: JourneyProps) {
  return props.steps.length ? <Timeline {...props} /> : null;
}

type JourneyProps = {
  steps: WorkflowStep[];
  approach?: string;
  label?: string;
  title?: string;
  className?: string;
};

function Timeline({
  steps,
  approach,
  label = "( 04 ) — Process",
  title = "From first idea to final frame.",
  className,
}: {
  steps: WorkflowStep[];
  approach?: string;
  label?: string;
  title?: string;
  className?: string;
}) {
  const root = useRef<HTMLElement>(null);
  const n = steps.length;

  useGSAP(
    () => {
      if (!n) return;
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const paths = gsap.utils.toArray<SVGPathElement>("[data-draw]");
        paths.forEach((path) => {
          const len = path.getTotalLength();
          gsap.set(path, { strokeDasharray: len, strokeDashoffset: len });
          gsap.to(path, {
            strokeDashoffset: 0,
            ease: "none",
            scrollTrigger: { trigger: "[data-track]", start: "top 65%", end: "bottom 65%", scrub: true },
          });
        });
        gsap.utils.toArray<HTMLElement>("[data-step]").forEach((el) => {
          ScrollTrigger.create({
            trigger: el,
            start: "top 65%",
            onToggle: (s) => el.classList.toggle("is-lit", s.isActive || s.progress > 0),
            onEnter: () => el.classList.add("is-lit"),
            onLeaveBack: () => el.classList.remove("is-lit"),
          });
          gsap.from(el.querySelector("[data-step-body]"), {
            opacity: 0, y: 30, duration: 1.1, ease: "power3.out",
            scrollTrigger: { trigger: el, start: "top 80%", once: true },
          });
        });
      });
      mm.add("(prefers-reduced-motion: reduce)", () => {
        gsap.utils.toArray<HTMLElement>("[data-step]").forEach((el) => el.classList.add("is-lit"));
      });
    },
    { scope: root, dependencies: [n] },
  );

  if (!n) return null;
  // Winding path through each milestone (desktop): alternates left and right of centre.
  const H = n * 100;
  let d = "M 50 0";
  for (let i = 0; i < n; i++) {
    const y = i * 100 + 50;
    const swing = i % 2 === 0 ? 18 : 82;
    d += ` C ${swing} ${y - 40}, ${swing} ${y - 10}, 50 ${y}`;
  }
  d += ` L 50 ${H}`;

  return (
    <section ref={root} data-opaque aria-labelledby="journey-heading" className={cn("relative bg-ink section-y", className)}>
      <div className="container-cinema">
        <div className="mb-20 grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="eyebrow mb-6">{label}</p>
            <h2 id="journey-heading" className="h-page max-w-[13ch]">{title}</h2>
          </div>
          {approach && (
            <div className="lead space-y-5 self-end lg:col-span-5 lg:col-start-8">
              {approach.split(/\n{2,}/).filter(Boolean).slice(0, 2).map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          )}
        </div>

        <div data-track className="relative">
          <svg aria-hidden className="absolute inset-y-0 left-1/2 hidden h-full w-[min(70%,820px)] -translate-x-1/2 md:block" viewBox={`0 0 100 ${H}`} preserveAspectRatio="none">
            <path d={d} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
            <path data-draw d={d} fill="none" stroke="#c6a16b" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
          </svg>
          <svg aria-hidden className="absolute inset-y-0 left-4 h-full w-px md:hidden" viewBox={`0 0 2 ${H}`} preserveAspectRatio="none">
            <path d={`M 1 0 L 1 ${H}`} stroke="rgba(255,255,255,0.1)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
            <path data-draw d={`M 1 0 L 1 ${H}`} stroke="#c6a16b" strokeWidth="1.5" vectorEffect="non-scaling-stroke" fill="none" />
          </svg>

          <ol className="relative">
            {steps.map((s, i) => (
              <li key={s.title + i} data-step className="group relative flex min-h-[44vh] items-center md:min-h-[52vh]">
                <span className="absolute left-4 top-1/2 flex size-4 -translate-x-1/2 -translate-y-1/2 items-center justify-center md:left-1/2" aria-hidden>
                  <span className="absolute inset-0 rounded-full border border-paper/30 bg-ink transition-colors duration-700 group-[.is-lit]:border-gold" />
                  <span className="relative size-1.5 scale-0 rounded-full bg-gold transition-transform duration-700 group-[.is-lit]:scale-100" />
                  <span className="absolute inset-[-10px] scale-50 rounded-full bg-gold/20 opacity-0 transition-all duration-1000 group-[.is-lit]:scale-100 group-[.is-lit]:opacity-100" />
                </span>
                <div
                  data-step-body
                  className={cn(
                    "w-full pl-12 md:w-[42%] md:pl-0",
                    i % 2 === 0 ? "md:mr-auto md:pr-10 md:text-right" : "md:ml-auto md:pl-10",
                  )}
                >
                  <p className="mb-3 text-sm tabular-nums text-mute transition-colors duration-700 group-[.is-lit]:text-gold">Step {pad2(i + 1)}</p>
                  <h3 className="text-[clamp(2rem,4vw,3.5rem)] font-light leading-none tracking-[-0.04em] text-paper/40 transition-colors duration-700 group-[.is-lit]:text-paper">
                    {s.title}
                  </h3>
                  {s.description && <p className={cn("mt-4 max-w-sm leading-relaxed text-mute", i % 2 === 0 && "md:ml-auto")}>{s.description}</p>}
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
