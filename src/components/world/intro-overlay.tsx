"use client";

import { useEffect, useRef, useState } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { lockScroll, unlockScroll } from "@/lib/smooth-scroll";
import { getWorldState, patchWorld, useWorldState } from "@/lib/world/store";
import { monogram } from "@/lib/utils/monogram";

import { INTRO_KEY as KEY } from "./intro-gate";

/**
 * The opening scene: a real loading counter (driven by the 3D world's asset loading),
 * the name assembling letter by letter, then an "Enter" action that opens the lens
 * iris and lifts the shutters. Skip is available from the first frame; Enter, Space
 * or a scroll also enter.
 */
export function IntroOverlay({ name, label }: { name: string; label: string }) {
  const root = useRef<HTMLDivElement>(null);
  const [play, setPlay] = useState(false);
  const [ready, setReady] = useState(false);
  const loaded = useWorldState((s) => s.loaded);
  const status = useWorldState((s) => s.status);
  const shown = useRef(0);
  const counter = useRef<HTMLSpanElement>(null);
  const leaving = useRef(false);

  // Read the gate decided by the inline script.
  useEffect(() => {
    const playIntro = document.documentElement.dataset.intro === "play";
    const id = requestAnimationFrame(() => {
      if (playIntro) {
        setPlay(true);
        lockScroll();
      } else {
        patchWorld({ introDone: true });
        getWorldState().world?.setIris(1);
      }
    });
    return () => cancelAnimationFrame(id);
  }, []);

  // Count up smoothly towards the real load progress (never faster than ~1.4s overall).
  useEffect(() => {
    if (!play) return;
    const target = status === "fallback" ? 1 : loaded;
    const tween = gsap.to(shown, {
      current: target * 100,
      duration: 1.4,
      ease: "power2.out",
      onUpdate: () => {
        if (counter.current) counter.current.textContent = String(Math.round(shown.current)).padStart(3, "0");
      },
      onComplete: () => {
        if (target >= 1) setReady(true);
      },
    });
    return () => {
      tween.kill();
    };
  }, [play, loaded, status]);

  useGSAP(
    () => {
      if (!play) return;
      gsap.from("[data-intro-char]", { yPercent: 110, duration: 1.1, ease: "expo.out", stagger: 0.035, delay: 0.2 });
      gsap.from("[data-intro-fade]", { opacity: 0, duration: 1, delay: 0.6, stagger: 0.1 });
    },
    { scope: root, dependencies: [play] },
  );

  useGSAP(
    () => {
      if (ready) gsap.fromTo("[data-intro-enter]", { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.9, ease: "expo.out" });
    },
    { scope: root, dependencies: [ready] },
  );

  const finish = (instant: boolean) => {
    if (leaving.current) return;
    leaving.current = true;
    try {
      sessionStorage.setItem(KEY, "1");
    } catch {
      /* private mode */
    }
    getWorldState().world?.setIris(1);
    const done = () => {
      delete document.documentElement.dataset.intro;
      unlockScroll();
      setPlay(false);
      patchWorld({ introDone: true });
    };
    if (instant || !root.current) return done();
    gsap
      .timeline({ onComplete: done })
      .to("[data-intro-ui]", { opacity: 0, y: -20, duration: 0.5, ease: "power2.in" })
      .to("[data-shutter='top']", { yPercent: -100, duration: 1.3, ease: "expo.inOut" }, 0.25)
      .to("[data-shutter='bottom']", { yPercent: 100, duration: 1.3, ease: "expo.inOut" }, 0.25);
  };

  // Keyboard / wheel entry once everything has loaded.
  useEffect(() => {
    if (!play || !ready) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        finish(false);
      }
    };
    const onWheel = (e: WheelEvent) => e.deltaY > 20 && finish(false);
    window.addEventListener("keydown", onKey);
    window.addEventListener("wheel", onWheel, { passive: true });
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("wheel", onWheel);
    };
  }, [play, ready]);

  if (!play) return <div className="intro-cover" aria-hidden />;
  const letters = Array.from(name || "Nishit Gundecha");

  return (
    <div ref={root} className="intro-overlay fixed inset-0 z-[90]" role="dialog" aria-modal="true" aria-label="Intro">
      <div data-shutter="top" className="absolute inset-x-0 top-0 h-1/2 bg-ink" />
      <div data-shutter="bottom" className="absolute inset-x-0 bottom-0 h-1/2 bg-ink" />

      <div data-intro-ui className="relative flex h-full flex-col justify-between p-6 sm:p-10">
        <div className="flex items-start justify-between">
          <span data-intro-fade className="font-display text-2xl italic">{monogram(name)}</span>
          <button
            type="button"
            onClick={() => finish(true)}
            className="link-underline -m-2 p-2 text-xs uppercase tracking-[0.2em] text-mute hover:text-paper"
          >
            Skip intro
          </button>
        </div>

        <div className="flex flex-col items-center text-center">
          <p data-intro-fade className="eyebrow mb-6">{label}</p>
          <h2 className="overflow-hidden text-[clamp(2.6rem,9vw,8.5rem)] font-light leading-none tracking-[-0.045em]" aria-label={name}>
            {letters.map((c, i) => (
              <span key={i} data-intro-char className="inline-block whitespace-pre" aria-hidden>
                {c}
              </span>
            ))}
          </h2>
          <div className="mt-12 h-14">
            {ready ? (
              <button
                type="button"
                data-intro-enter
                data-cursor="enter"
                onClick={() => finish(false)}
                className="group relative flex items-center gap-4 rounded-full border border-paper/25 py-3 pl-6 pr-3 text-sm transition-colors hover:border-paper"
              >
                Enter the frame
                <span className="relative flex size-8 items-center justify-center rounded-full bg-paper text-ink">
                  <span className="absolute inset-0 animate-ping rounded-full bg-paper/40 motion-reduce:hidden" />
                  <span className="relative ml-0.5 block size-0 border-y-[5px] border-l-[8px] border-y-transparent border-l-ink" />
                </span>
              </button>
            ) : (
              <p data-intro-fade className="text-xs uppercase tracking-[0.2em] text-mute">Loading the world</p>
            )}
          </div>
        </div>

        <div data-intro-fade className="flex items-end justify-between gap-6">
          <p className="max-w-[16rem] text-xs leading-relaxed text-mute">
            Best experienced with sound off and the lights low. Press Enter to begin.
          </p>
          <div className="flex flex-col items-end gap-3">
            <span ref={counter} className="text-5xl font-extralight tabular-nums tracking-tight sm:text-7xl">000</span>
            <span className="block h-px w-40 overflow-hidden bg-line">
              <span className="block h-px origin-left bg-gold transition-transform duration-500" style={{ transform: `scaleX(${status === "fallback" ? 1 : loaded})` }} />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
