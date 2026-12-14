import { ScrubWords } from "@/components/motion/scrub-words";

/** The philosophy quote, in the serif, filling in word by word as it scrolls past. */
export function PhilosophySection({ text }: { text: string }) {
  if (!text.trim()) return null;
  return (
    <section id="philosophy" aria-labelledby="philosophy-heading" className="border-t border-line section-y">
      <div className="container-cinema grid gap-8 lg:grid-cols-12">
        <h2 id="philosophy-heading" className="eyebrow lg:col-span-3">Philosophy</h2>
        <blockquote className="lg:col-span-9">
          <ScrubWords
            text={`“${text.trim()}”`}
            className="font-display text-[clamp(2rem,4.2vw,3.75rem)] italic leading-[1.15] text-paper"
            start="top 80%"
            end="bottom 55%"
          />
        </blockquote>
      </div>
    </section>
  );
}
