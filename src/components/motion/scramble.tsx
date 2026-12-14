"use client";

import { useEffect, useRef } from "react";

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ/—_#";

/** Cycles through `words`, morphing between them with a decoding scramble. */
export function Scramble({ words, interval = 2600, className }: { words: string[]; interval?: number; className?: string }) {
  const el = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const node = el.current;
    if (!node || words.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let i = 0;
    let raf = 0;
    const morph = (from: string, to: string) => {
      const len = Math.max(from.length, to.length);
      const start = performance.now();
      const frame = (now: number) => {
        const p = Math.min((now - start) / 900, 1);
        let out = "";
        for (let k = 0; k < len; k++) {
          const settle = k / len;
          if (p > settle + 0.25) out += to[k] ?? "";
          else if (p > settle) out += GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
          else out += from[k] ?? "";
        }
        node.textContent = out;
        if (p < 1) raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
    };
    const id = window.setInterval(() => {
      const from = words[i];
      i = (i + 1) % words.length;
      morph(from, words[i]);
    }, interval);
    return () => {
      window.clearInterval(id);
      cancelAnimationFrame(raf);
    };
  }, [words, interval]);
  return (
    <span ref={el} className={className} aria-live="off">
      {words[0]}
    </span>
  );
}
