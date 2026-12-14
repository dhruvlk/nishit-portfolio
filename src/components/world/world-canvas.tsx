"use client";

import { useEffect, useRef } from "react";
import { patchWorld, useWorldState } from "@/lib/world/store";
import type { WorldProject } from "@/lib/world/engine";
import { cn } from "@/lib/utils/cn";

/**
 * Full-screen fixed WebGL canvas behind the page. The engine (three.js, ~150 KB gz)
 * is code-split and only fetched on pages that use the world. Without WebGL the
 * canvas never mounts and an atmospheric CSS backdrop is shown instead; every
 * section above it keeps its own content, so nothing depends on the 3D.
 */
export function WorldCanvas({
  projects,
  start = 0,
  className,
}: {
  projects: WorldProject[];
  start?: number;
  className?: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const status = useWorldState((s) => s.status);
  const projectKey = projects.map((p) => p.image ?? p.title).join("|");

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let disposed = false;
    let cleanup: (() => void) | undefined;
    patchWorld({ status: "loading", loaded: 0 });

    void import("@/lib/world/engine").then(async ({ World, webglAvailable }) => {
      if (disposed) return;
      if (!webglAvailable()) {
        patchWorld({ status: "fallback", loaded: 1 });
        return;
      }
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const coarse = window.matchMedia("(pointer: coarse)").matches;
      const nav = navigator as Navigator & { deviceMemory?: number };
      const quality = !coarse && window.innerWidth >= 1024 && (nav.deviceMemory ?? 8) >= 4 ? "high" : "low";
      let world: InstanceType<typeof World>;
      try {
        world = new World({
          canvas: el,
          quality,
          reduced,
          projects,
          start,
          onProgress: (v) => !disposed && patchWorld({ loaded: v }),
        });
        await world.init();
      } catch (err) {
        console.warn("[world] WebGL unavailable, using fallback", err);
        if (!disposed) patchWorld({ status: "fallback", loaded: 1 });
        return;
      }
      if (disposed) {
        world.dispose();
        return;
      }
      const onMove = (e: PointerEvent) => {
        world.setPointer((e.clientX / window.innerWidth) * 2 - 1, -((e.clientY / window.innerHeight) * 2 - 1));
      };
      window.addEventListener("pointermove", onMove, { passive: true });
      patchWorld({ world, status: "ready", loaded: 1 });
      cleanup = () => {
        window.removeEventListener("pointermove", onMove);
        patchWorld({ world: null });
        world.dispose();
      };
    });

    return () => {
      disposed = true;
      cleanup?.();
      patchWorld({ status: "idle", world: null });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- rebuild only when the project set changes
  }, [projectKey, start]);

  return (
    <div aria-hidden className={cn("pointer-events-none fixed inset-0 -z-10 h-lvh w-full", className)}>
      {status === "fallback" ? (
        <div className="absolute inset-0 bg-ink">
          <div className="absolute left-1/2 top-1/2 size-[80vmin] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(198,161,107,0.22),transparent_62%)]" />
          <div className="absolute left-1/2 top-1/2 size-[46vmin] -translate-x-1/2 -translate-y-1/2 rounded-full border border-gold/25" />
          <div className="absolute left-1/2 top-1/2 size-[30vmin] -translate-x-1/2 -translate-y-1/2 rounded-full border border-paper/10" />
        </div>
      ) : (
        <canvas
          ref={canvas}
          className={cn("size-full transition-opacity duration-[1.6s]", status === "ready" ? "opacity-100" : "opacity-0")}
        />
      )}
    </div>
  );
}
