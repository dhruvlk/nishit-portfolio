"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

const seen = { first: true };

/**
 * Route transition: on client-side navigation a dark panel with a thin gold line
 * wipes up off the new page. The very first load is left alone (the home page has its
 * own intro) and nothing runs with reduced motion. Only the overlay is animated, so
 * fixed/sticky layouts and GSAP scroll triggers inside the page are unaffected.
 */
export default function Template({ children }: { children: React.ReactNode }) {
  const reduced = useReducedMotion();
  const [isFirst] = useState(() => seen.first);
  useEffect(() => {
    seen.first = false;
  }, []);
  const animate = !isFirst && !reduced;
  return (
    <>
      {animate && (
        <motion.div
          aria-hidden
          className="pointer-events-none fixed inset-0 z-[80] flex items-center justify-center bg-ink"
          initial={{ clipPath: "inset(0% 0% 0% 0%)" }}
          animate={{ clipPath: "inset(0% 0% 100% 0%)" }}
          transition={{ duration: 0.85, ease: [0.77, 0, 0.175, 1], delay: 0.1 }}
        >
          <motion.span
            className="block h-px w-40 origin-left bg-gold"
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          />
        </motion.div>
      )}
      {children}
    </>
  );
}
