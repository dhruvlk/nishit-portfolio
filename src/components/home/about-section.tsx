"use client";

import { useRef } from "react";
import { gsap, useGSAP, MOTION_OK } from "@/lib/gsap";
import { Portrait } from "@/components/common/portrait";
import { TextReveal } from "@/components/animations/text-reveal";
import { DistortImage } from "@/components/motion/distort-image";
import { MagneticLink } from "@/components/motion/magnetic";
import type { Profile } from "@/types/content";

/** Editorial preview: layered portrait + behind-the-scenes still, masked reveals, one call to action. */
export function AboutSection({ profile }: { profile: Profile }) {
  const root = useRef<HTMLElement>(null);
  const bio = (profile.short_bio || profile.biography).split(/\n{2,}/).filter(Boolean).slice(0, 2);
  const still = profile.about_images[1] ?? profile.about_images[0];

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.fromTo("[data-mask]", { clipPath: "inset(100% 0% 0% 0%)" }, {
          clipPath: "inset(0% 0% 0% 0%)", duration: 1.6, ease: "expo.inOut", stagger: 0.2,
          scrollTrigger: { trigger: root.current, start: "top 70%", once: true },
        });
        if (root.current?.querySelector("[data-depth]")) gsap.fromTo("[data-depth]", { yPercent: 12 }, {
          yPercent: -12, ease: "none",
          scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom top", scrub: true },
        });
        gsap.from("[data-bio]", {
          opacity: 0, y: 24, duration: 1.1, ease: "power3.out", stagger: 0.12,
          scrollTrigger: { trigger: "[data-bio]", start: "top 85%", once: true },
        });
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} id="about" data-opaque aria-labelledby="about-heading" className="relative overflow-hidden bg-ink section-y">
      <div className="container-cinema grid items-center gap-16 lg:grid-cols-12">
        <div className="relative lg:col-span-5">
          <div data-mask className="relative w-[82%]">
            <Portrait url={profile.portrait_url} name={profile.full_name} />
          </div>
          {still && (
            <div data-depth className="absolute -bottom-10 right-0 w-[48%]">
              <div data-mask>
                <DistortImage src={still.url} alt={still.caption || "Behind the scenes"} sizes="25vw" className="aspect-[4/5] bg-ink-2" />
              </div>
              {still.caption && <p className="mt-2 text-[11px] text-mute">{still.caption}</p>}
            </div>
          )}
        </div>

        <div className="lg:col-span-6 lg:col-start-7">
          <p className="eyebrow mb-6">( 03 ) — About</p>
          <TextReveal as="h2" id="about-heading" mode="chars" mobileMode="words" className="h-page max-w-[14ch]">
            Behind Every Frame, There&apos;s a Story.
          </TextReveal>
          <div className="lead mt-10 max-w-lg space-y-5">
            {bio.map((p, i) => (
              <p key={i} data-bio>
                {p}
              </p>
            ))}
          </div>
          <div data-bio className="mt-10">
            <MagneticLink href="/about" variant="ghost">
              More About Me
            </MagneticLink>
          </div>
        </div>
      </div>
    </section>
  );
}
