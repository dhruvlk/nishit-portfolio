"use client";

import { useEffect } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { withWorld } from "@/lib/world/store";

/**
 * Maps page scroll to the camera's journey through the world. Each chapter owns a
 * slice of world progress; opaque chapters in between pause rendering entirely
 * while they cover the screen.
 */
export function HomeDirector() {
  useEffect(
    () =>
      withWorld((w) => {
        const ctx = gsap.context(() => {
          const span = (sel: string, start: string, end: string, a: number, b: number) => {
            const trigger = document.querySelector(sel);
            if (!trigger) return;
            ScrollTrigger.create({
              trigger,
              start,
              end,
              onUpdate: (s) => w.setProgress(a + (b - a) * s.progress),
              onLeave: () => w.setProgress(b),
              onLeaveBack: () => w.setProgress(a),
            });
          };
          span("#hero", "top top", "bottom top", 0, 0.35);
          span("#manifesto", "top top", "bottom bottom", 0.35, 1);
          span("#creative", "top bottom", "top top", 1, 2);
          span("#creative", "top top", "bottom bottom", 2, 3);
          span("#finale", "top bottom", "top top", 3, 4);
          const finale = document.querySelector("#finale");
          if (finale) ScrollTrigger.create({
            trigger: finale,
            start: "top 40%",
            end: "bottom bottom",
            onUpdate: (s) => w.setConverge(s.progress),
            onLeaveBack: () => w.setConverge(0),
          });

          const covering = new Set<Element>();
          document.querySelectorAll("[data-opaque]").forEach((el) =>
            ScrollTrigger.create({
              trigger: el,
              start: "top top",
              end: "bottom bottom",
              onToggle: (s) => {
                if (s.isActive) covering.add(el);
                else covering.delete(el);
                w.setActive(covering.size === 0);
              },
            }),
          );
          ScrollTrigger.refresh();
        });
        return () => {
          ctx.revert();
          w.setActive(true);
        };
      }),
    [],
  );
  return null;
}
