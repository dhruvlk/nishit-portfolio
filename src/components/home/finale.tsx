"use client";

import { SocialLinks } from "@/components/common/social-links";
import { TextReveal } from "@/components/animations/text-reveal";
import { MagneticLink } from "@/components/motion/magnetic";
import type { Profile, SocialLink } from "@/types/content";

/** Environment 04 — the final destination: the lens projects light toward you as the closing line lands. */
export function Finale({ profile, socials }: { profile: Profile; socials: SocialLink[] }) {
  return (
    <section id="finale" aria-labelledby="finale-heading" className="relative h-[170vh]">
      <div className="sticky top-0 flex h-svh items-end">
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-linear-to-t from-ink via-ink/60 to-transparent" aria-hidden />
        <div className="container-cinema relative pb-16 md:pb-24">
          <p className="eyebrow mb-6">( 07 ) — Contact</p>
          <TextReveal as="h2" id="finale-heading" mode="chars" mobileMode="words" start="top 75%" className="h-display max-w-[11ch]">
            Let&apos;s Create Something Meaningful.
          </TextReveal>
          <div className="mt-10 flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
            <p className="lead max-w-md !text-paper/75">
              Have a story worth telling? Share a few details and let&apos;s talk about bringing it to the screen.
            </p>
            <div className="flex flex-col items-start gap-5 md:items-end">
              <MagneticLink href="/contact">Start a Conversation</MagneticLink>
              {profile.email && (
                <a href={`mailto:${profile.email}`} className="link-underline text-sm text-paper/80">
                  {profile.email}
                </a>
              )}
              <SocialLinks links={socials} itemClassName="text-sm text-mute hover:text-paper" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
