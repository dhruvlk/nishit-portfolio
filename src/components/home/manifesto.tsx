import { ScrubWords } from "@/components/motion/scrub-words";

/**
 * Transitional chapter: while the camera dives through the iris, the manifesto
 * fills in word by word (sticky, so it holds the frame during the flight).
 */
export function Manifesto({ tagline, intro }: { tagline: string; intro: string }) {
  return (
    <section id="manifesto" aria-label="Manifesto" className="relative h-[230vh]">
      <div className="sticky top-0 flex h-svh items-center">
        <div className="container-cinema">
          <p className="eyebrow mb-8">( 01 ) — Manifesto</p>
          <ScrubWords
            as="p"
            trigger="#manifesto"
            start="top top"
            end="65% bottom"
            text={`${tagline} ${intro}`.trim()}
            accent={["story", "seen", "cinematic", "storytelling"]}
            className="max-w-[22ch] text-[clamp(2rem,5.2vw,5rem)] font-light leading-[1.05] tracking-[-0.04em] [text-shadow:0_2px_30px_rgba(0,0,0,0.6)]"
          />
        </div>
      </div>
    </section>
  );
}
