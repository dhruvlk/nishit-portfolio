import type { Metadata } from "next";
import { TextReveal } from "@/components/animations/text-reveal";
import { WorkIndex } from "@/components/portfolio/work-index";
import { getCategories, getPublishedProjects, getSiteSettings } from "@/lib/data/public";
import { shareImage, socialMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSiteSettings();
  const siteName = s.site_name || "Nishit Gundecha";
  const description = "Commercials, brand films, music videos, short films, documentaries and corporate films.";
  return {
    title: "Work",
    description,
    alternates: { canonical: "/work" },
    ...socialMetadata({ path: "/work", title: `Work | ${siteName}`, description, image: shareImage(s), siteName }),
  };
}

export default async function WorkPage() {
  const [projects, categories] = await Promise.all([getPublishedProjects(), getCategories()]);
  return (
    <>
      <header className="container-cinema pb-14 pt-36 sm:pt-44">
        <p className="eyebrow mb-6">Portfolio — {String(projects.length).padStart(2, "0")} projects</p>
        <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <TextReveal as="h1" mode="chars" className="h-display">
            Work
          </TextReveal>
          <p className="lead max-w-sm md:pb-4 md:text-right">Commercials, brand films, music videos, short films and documentaries. Hover a title to preview it.</p>
        </div>
      </header>
      <WorkIndex projects={projects} categories={categories} />
    </>
  );
}
