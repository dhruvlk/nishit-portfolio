import type { Metadata } from "next";
import { AboutComposition } from "@/components/about/composition";
import { ExpertiseExplorer } from "@/components/about/expertise-explorer";
import { PhilosophySection } from "@/components/about/philosophy-section";
import { Reveal } from "@/components/animations/reveal";
import { TextReveal } from "@/components/animations/text-reveal";
import { Portrait } from "@/components/common/portrait";
import { Journey } from "@/components/home/journey";
import { ScrubWords } from "@/components/motion/scrub-words";
import { getProfile, getSiteSettings } from "@/lib/data/public";
import { shareImage, socialMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const [p, s] = await Promise.all([getProfile(), getSiteSettings()]);
  const siteName = s.site_name || "Nishit Gundecha";
  const description = p.intro || p.short_bio.split(/\n{2,}/)[0] || `${p.full_name} — ${p.professional_title}`;
  return {
    title: "About",
    description,
    alternates: { canonical: "/about" },
    ...socialMetadata({ path: "/about", title: `About | ${siteName}`, description, image: shareImage(s), siteName }),
  };
}

export default async function AboutPage() {
  const profile = await getProfile();
  const bio = (profile.biography || profile.short_bio).split(/\n{2,}/).filter(Boolean);

  return (
    <>
      {/* 1. Introduction */}
      <header className="container-cinema pb-20 pt-36 sm:pt-44 md:pb-28">
        <p className="eyebrow mb-6">About — {profile.professional_title}</p>
        <TextReveal as="h1" mode="chars" mobileMode="words" className="h-display">
          {profile.full_name || "About"}
        </TextReveal>
        <div className="mt-12 grid gap-10 border-t border-line pt-10 lg:grid-cols-12">
          {profile.tagline && (
            <ScrubWords text={profile.tagline} className="text-[clamp(1.75rem,3vw,2.75rem)] font-light leading-[1.15] tracking-[-0.03em] lg:col-span-7" start="top 90%" end="top 40%" />
          )}
          {profile.intro && <p className="lead max-w-md lg:col-span-4 lg:col-start-9">{profile.intro}</p>}
        </div>
      </header>

      <AboutComposition images={profile.about_images} />

      {/* 2. Biography */}
      <section aria-labelledby="bio-heading" className="section-y">
        <div className="container-cinema grid gap-14 md:grid-cols-12 lg:gap-12">
          <div className="md:col-span-5 lg:col-span-4">
            <Portrait url={profile.portrait_url} name={profile.full_name} className="max-w-sm md:sticky md:top-28 md:max-w-none" />
          </div>
          <Reveal className="md:col-span-7 lg:col-span-6 lg:col-start-7">
            <p className="eyebrow mb-6">Biography</p>
            <h2 id="bio-heading" className="h-section max-w-[16ch]">Behind Every Frame, There&apos;s a Story.</h2>
            <div className="mt-10 space-y-6 text-lg leading-relaxed text-paper/80">
              {bio.length > 0 ? bio.map((p, i) => <p key={i}>{p}</p>) : <p className="text-mute">A biography hasn&apos;t been added yet.</p>}
            </div>
            {profile.clients.length > 0 && (
              <div className="mt-12 border-t border-line pt-8">
                <p className="mb-3 text-sm text-mute">Selected clients</p>
                <p className="text-lg">{profile.clients.join(" · ")}</p>
              </div>
            )}
          </Reveal>
        </div>
      </section>

      {/* 3. Philosophy  4. Workflow  5. Expertise */}
      <PhilosophySection text={profile.philosophy} />
      <Journey steps={profile.workflow} approach={profile.approach} label="Process" title="Editing & Production Workflow" className="border-t border-line" />
      <ExpertiseExplorer items={profile.expertise} />
    </>
  );
}
