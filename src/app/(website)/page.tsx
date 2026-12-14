import type { Metadata } from "next";
import { AboutSection } from "@/components/home/about-section";
import { CreativeUniverse } from "@/components/home/creative-universe";
import { Finale } from "@/components/home/finale";
import { Hero } from "@/components/home/hero";
import { Journey } from "@/components/home/journey";
import { Manifesto } from "@/components/home/manifesto";
import { ProjectUniverse } from "@/components/home/project-universe";
import { ShowreelSection } from "@/components/home/showreel-section";
import { HomeDirector } from "@/components/world/home-director";
import { IntroOverlay } from "@/components/world/intro-overlay";
import { WorldCanvas } from "@/components/world/world-canvas";
import { getFeaturedProjects, getProfile, getShowreel, getSiteSettings, getSocialLinks } from "@/lib/data/public";

/** Title, description, Open Graph and Twitter come from the root layout; this pins the canonical. */
export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default async function HomePage() {
  const [settings, profile, showreel, featured, socials] = await Promise.all([
    getSiteSettings(),
    getProfile(),
    getShowreel(),
    getFeaturedProjects(6),
    getSocialLinks(),
  ]);
  const showShowreel = showreel.is_enabled && showreel.video_source !== "none" && Boolean(showreel.video_url);
  const worldProjects = featured.map((p) => ({ title: p.title, image: p.thumbnail_url }));

  return (
    <>
      <WorldCanvas projects={worldProjects} />
      <IntroOverlay name={profile.full_name || settings.site_name} label={settings.hero_label} />
      <HomeDirector />
      <Hero
        name={profile.full_name}
        label={settings.hero_label}
        heading={settings.hero_heading}
        description={settings.hero_description}
        posterUrl={settings.hero_poster_url}
      />
      <Manifesto tagline={profile.tagline || settings.footer_text} intro={profile.intro} />
      <ProjectUniverse projects={featured} />
      <AboutSection profile={profile} />
      <Journey steps={profile.workflow} approach={profile.approach} />
      <CreativeUniverse items={profile.expertise} />
      {showShowreel && <ShowreelSection showreel={showreel} />}
      <Finale profile={profile} socials={socials} />
    </>
  );
}
