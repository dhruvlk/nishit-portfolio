"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "framer-motion";
import { SocialLinks } from "@/components/common/social-links";
import { lockScroll, unlockScroll } from "@/lib/smooth-scroll";
import type { SocialLink } from "@/types/content";
import { canOptimizeImage } from "@/lib/utils/media";
import { monogram } from "@/lib/utils/monogram";
import { cn } from "@/lib/utils/cn";

const NAV = [
  { href: "/", label: "Home", note: "The opening scene" },
  { href: "/work", label: "Work", note: "Selected films & edits" },
  { href: "/about", label: "About", note: "The person behind the cut" },
  { href: "/contact", label: "Contact", note: "Start a conversation" },
];
const ease = [0.16, 1, 0.3, 1] as const;

function isActive(href: string, pathname: string | null) {
  if (!pathname) return false;
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

function MenuLinks({ onNavigate, onHover }: { onNavigate: () => void; onHover: (i: number) => void }) {
  const pathname = usePathname();
  return (
    <ul className="flex flex-col">
      {NAV.map((item, i) => {
        const active = isActive(item.href, pathname);
        return (
          <li key={item.href} className="overflow-hidden">
            <motion.div
              initial={{ y: "105%" }}
              animate={{ y: "0%" }}
              exit={{ y: "105%", transition: { duration: 0.35, ease: [0.7, 0, 0.84, 0] } }}
              transition={{ duration: 0.9, ease, delay: 0.18 + i * 0.07 }}
            >
              <Link
                href={item.href}
                onClick={onNavigate}
                onPointerEnter={() => onHover(i)}
                onFocus={() => onHover(i)}
                aria-current={active ? "page" : undefined}
                data-cursor="hide"
                className="group flex items-baseline gap-5 py-1 sm:gap-8"
              >
                <span className="w-8 text-xs tabular-nums text-mute">0{i + 1}</span>
                <span
                  className={cn(
                    "text-[clamp(3rem,10vw,8.5rem)] font-light leading-[1.02] tracking-[-0.05em] transition-[color,transform] duration-700 ease-[var(--ease-out-expo)] group-hover:translate-x-4",
                    active ? "text-gold" : "text-paper/80 group-hover:text-paper",
                  )}
                >
                  {item.label}
                </span>
              </Link>
            </motion.div>
          </li>
        );
      })}
    </ul>
  );
}

export function SiteHeader({
  siteName,
  logoUrl,
  email,
  socials,
}: {
  siteName: string;
  logoUrl: string | null;
  email: string | null;
  socials: SocialLink[];
}) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hovered, setHovered] = useState(0);
  const button = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, "change", (y) => setScrolled(y > 24));

  useEffect(() => {
    if (!open) return;
    lockScroll();
    const btn = button.current;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
      // Keep keyboard focus inside the open menu.
      if (e.key === "Tab" && dialog.current) {
        const f = dialog.current.querySelectorAll<HTMLElement>("a,button");
        const all = [btn, ...Array.from(f)].filter(Boolean) as HTMLElement[];
        const first = all[0];
        const last = all[all.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    const id = window.setTimeout(() => dialog.current?.querySelector<HTMLElement>("a")?.focus(), 450);
    return () => {
      unlockScroll();
      window.removeEventListener("keydown", onKey);
      window.clearTimeout(id);
      btn?.focus({ preventScroll: true });
    };
  }, [open]);

  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-[60] transition-[background-color,backdrop-filter,border-color] duration-500",
          scrolled && !open ? "border-b border-line bg-ink/60 backdrop-blur-md" : "border-b border-transparent",
        )}
      >
        <div className="container-cinema flex h-16 items-center justify-between md:h-20">
          <Link href="/" onClick={() => setOpen(false)} className="flex h-11 items-center gap-3 text-paper" aria-label={`${siteName} — home`}>
            {logoUrl ? (
              <Image src={logoUrl} alt={siteName} width={120} height={32} className="h-6 w-auto object-contain" unoptimized={!canOptimizeImage(logoUrl)} />
            ) : (
              <>
                <span className="font-display text-[1.5rem] italic leading-none">{monogram(siteName)}</span>
                <span aria-hidden className="h-3.5 w-px bg-paper/25" />
                <span className="text-sm tracking-tight">{siteName}</span>
              </>
            )}
          </Link>

          <div className="flex items-center gap-8">
            <Link href="/contact" className="link-underline hidden text-sm text-paper/80 hover:text-paper md:inline">
              Let&apos;s talk
            </Link>
            <button
              ref={button}
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-controls="site-menu"
              className="group -mr-2 flex h-11 items-center gap-3 px-2 text-sm"
            >
              <span className="relative block h-5 overflow-hidden">
                <span className={cn("block transition-transform duration-500 ease-[var(--ease-out-expo)]", open && "-translate-y-full")}>Menu</span>
                <span className={cn("absolute left-0 top-full block transition-transform duration-500 ease-[var(--ease-out-expo)]", open && "-translate-y-full")}>Close</span>
              </span>
              <span className="relative block h-2.5 w-7" aria-hidden>
                <span className={cn("absolute left-0 h-px w-full bg-paper transition-transform duration-500 ease-[var(--ease-out-expo)]", open ? "top-1 rotate-45" : "top-0 group-hover:scale-x-75")} />
                <span className={cn("absolute left-0 h-px w-full bg-paper transition-transform duration-500 ease-[var(--ease-out-expo)]", open ? "top-1 -rotate-45" : "top-2.5")} />
              </span>
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div
            id="site-menu"
            ref={dialog}
            role="dialog"
            aria-modal="true"
            aria-label="Site menu"
            className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-ink"
            initial={{ clipPath: "inset(0% 0% 100% 0%)" }}
            animate={{ clipPath: "inset(0% 0% 0% 0%)" }}
            exit={{ clipPath: "inset(0% 0% 100% 0%)", transition: { duration: 0.6, ease: [0.77, 0, 0.175, 1], delay: 0.15 } }}
            transition={{ duration: 0.8, ease: [0.77, 0, 0.175, 1] }}
          >
            <div className="container-cinema grid flex-1 items-center gap-10 pb-10 pt-28 lg:grid-cols-12">
              <nav aria-label="Menu" className="lg:col-span-8">
                <Suspense fallback={null}>
                  <MenuLinks onNavigate={() => setOpen(false)} onHover={setHovered} />
                </Suspense>
              </nav>
              <motion.div
                className="hidden lg:col-span-4 lg:block"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1, transition: { delay: 0.5 } }}
                exit={{ opacity: 0, transition: { duration: 0.2 } }}
              >
                <p className="eyebrow mb-4">0{hovered + 1} / 04</p>
                <AnimatePresence mode="wait">
                  <motion.p
                    key={hovered}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ duration: 0.35 }}
                    className="text-3xl font-light tracking-tight"
                  >
                    {NAV[hovered].note}
                  </motion.p>
                </AnimatePresence>
                <svg className="mt-10 h-px w-full" aria-hidden>
                  <motion.line x1="0" y1="0.5" x2="100%" y2="0.5" stroke="currentColor" className="text-gold" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.4, ease, delay: 0.5 }} />
                </svg>
              </motion.div>
            </div>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { delay: 0.6 } }}
              exit={{ opacity: 0, transition: { duration: 0.15 } }}
              className="container-cinema flex flex-col gap-4 border-t border-line py-7 sm:flex-row sm:items-center sm:justify-between"
            >
              {email ? (
                <a href={`mailto:${email}`} className="link-underline w-fit text-sm text-paper/80">
                  {email}
                </a>
              ) : (
                <span className="text-sm text-mute">Senior Video Editor &amp; Production Head</span>
              )}
              <SocialLinks links={socials} itemClassName="text-sm text-mute hover:text-paper" />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
