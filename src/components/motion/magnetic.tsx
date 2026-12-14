"use client";

import Link from "next/link";
import { motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

const MotionLink = motion.create(Link);

/** Pill button with a magnetic pull toward the pointer and a fill that rises on hover. */
export function MagneticLink({
  href,
  children,
  variant = "primary",
  className,
  cursor,
}: {
  href: string;
  children: ReactNode;
  variant?: "primary" | "ghost";
  className?: string;
  cursor?: string;
}) {
  const reduced = useReducedMotion();
  const x = useSpring(useMotionValue(0), { stiffness: 200, damping: 16, mass: 0.4 });
  const y = useSpring(useMotionValue(0), { stiffness: 200, damping: 16, mass: 0.4 });
  const move = (e: React.PointerEvent<HTMLElement>) => {
    if (reduced || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - r.left - r.width / 2) * 0.3);
    y.set((e.clientY - r.top - r.height / 2) * 0.4);
  };
  const reset = () => {
    x.set(0);
    y.set(0);
  };
  return (
    <MotionLink
      href={href}
      style={{ x, y }}
      onPointerMove={move}
      onPointerLeave={reset}
      whileTap={{ scale: 0.97 }}
      data-cursor={cursor ?? "hide"}
      className={cn(
        "group relative inline-flex h-12 items-center justify-center gap-2 overflow-hidden rounded-full px-7 text-sm font-medium",
        variant === "primary" ? "bg-paper text-ink" : "border border-paper/25 text-paper",
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          "absolute inset-0 translate-y-[101%] rounded-full transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:translate-y-0",
          variant === "primary" ? "bg-gold" : "bg-paper",
        )}
      />
      <span className={cn("relative flex items-center gap-2 transition-colors duration-500", variant === "ghost" && "group-hover:text-ink")}>
        {children}
      </span>
    </MotionLink>
  );
}
