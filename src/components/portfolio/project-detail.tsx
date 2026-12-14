import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { Reveal } from "@/components/animations/reveal";
import { ImageReveal } from "@/components/animations/image-reveal";
import { VideoPlayer } from "@/components/common/video-player";
import { ProjectGallery } from "./project-gallery";
import { ProjectHero } from "./project-hero";
import type { Project } from "@/types/content";
import { canOptimizeImage } from "@/lib/utils/media";

function externalLink(p: Project): { href: string; label: string } | null {
  if (!p.video_url) return null;
  if (p.video_source === "youtube") return { href: p.video_url, label: "Watch on YouTube" };
  if (p.video_source === "vimeo") return { href: p.video_url, label: "Watch on Vimeo" };
  return null;
}

/** Shared by the public /work/[slug] page and the admin preview. All content comes from the CMS. */
export function ProjectDetail({
  project,
  prev = null,
  next = null,
  preview = false,
}: {
  project: Project;
  prev?: Project | null;
  next?: Project | null;
  preview?: boolean;
}) {
  const info = [
    project.category && { k: "Category", v: project.category.name },
    project.production_year && { k: "Year", v: String(project.production_year) },
    project.client_name && { k: "Client", v: project.client_name },
    project.is_demo && { k: "Type", v: "Sample project" },
  ].filter((m): m is { k: string; v: string } => Boolean(m));
  const paragraphs = project.description.split(/\n{2,}/).filter(Boolean);
  const meta = [project.category?.name, project.production_year].filter(Boolean).join(" · ");
  const ext = externalLink(project);

  return (
    <article className="[--accent:#c6a16b]">
      <ProjectHero title={project.title} meta={meta} demo={project.is_demo} image={project.thumbnail_url} />

      {!preview && (
        <div className="container-cinema pt-10">
          <Link href="/work" className="-my-3 inline-flex items-center gap-2 py-3 text-sm text-mute transition-colors hover:text-paper">
            <ArrowLeft className="size-3.5" aria-hidden /> All work
          </Link>
        </div>
      )}

      <section aria-label="Film" className="container-cinema pt-10">
        <ImageReveal className="aspect-video w-full bg-ink-2 shadow-[0_40px_120px_-40px_var(--accent)]">
          <div data-media className="size-full">
            <VideoPlayer source={project.video_source} url={project.video_url} poster={project.thumbnail_url} title={project.title} className="size-full" />
          </div>
        </ImageReveal>
      </section>

      <section aria-labelledby="story-heading" className="container-cinema grid gap-14 py-24 md:py-32 lg:grid-cols-12">
        <Reveal className="lg:col-span-7">
          <h2 id="story-heading" className="eyebrow mb-8">The story</h2>
          {project.summary && <p className="mb-8 text-[clamp(1.6rem,2.6vw,2.4rem)] font-light leading-[1.2] tracking-[-0.03em]">{project.summary}</p>}
          <div className="space-y-6 text-lg leading-relaxed text-paper/75">
            {paragraphs.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
          {ext && (
            <a href={ext.href} target="_blank" rel="noopener noreferrer" className="link-underline mt-10 inline-flex items-center gap-2 text-sm">
              {ext.label} <ArrowUpRight className="size-3.5" aria-hidden />
            </a>
          )}
        </Reveal>

        <Reveal className="lg:col-span-4 lg:col-start-9">
          <dl className="divide-y divide-line border-y border-line">
            {info.map((m) => (
              <div key={m.k} className="flex justify-between gap-6 py-4 text-sm">
                <dt className="text-mute">{m.k}</dt>
                <dd className="text-right">{m.v}</dd>
              </div>
            ))}
          </dl>
          {project.services.length > 0 && (
            <div className="mt-10">
              <h3 className="mb-4 text-sm text-mute">Craft &amp; tools</h3>
              <ul className="flex flex-wrap gap-2">
                {project.services.map((s) => (
                  <li key={s} className="rounded-full border border-line px-3.5 py-1.5 text-sm text-paper/80">
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {project.credits.length > 0 && (
            <dl className="mt-10 divide-y divide-line border-y border-line">
              {project.credits.map((c, i) => (
                <div key={`${c.role}-${i}`} className="flex justify-between gap-6 py-4 text-sm">
                  <dt className="text-mute">{c.role}</dt>
                  <dd className="text-right">{c.name}</dd>
                </div>
              ))}
            </dl>
          )}
        </Reveal>
      </section>

      <ProjectGallery items={project.gallery} title={project.title} exclude={project.thumbnail_url} />

      {!preview && (prev || next) && (
        <nav aria-label="More projects" className="mt-24 grid border-t border-line md:grid-cols-2">
          {[
            { p: prev, label: "Previous project", Icon: ArrowLeft },
            { p: next, label: "Next project", Icon: ArrowRight },
          ].map(({ p, label, Icon }, i) =>
            p ? (
              <Link
                key={label}
                href={`/work/${p.slug}`}
                data-cursor="view"
                className={`group relative block overflow-hidden ${i === 0 ? "md:border-r md:border-line" : "border-t border-line md:border-t-0"}`}
              >
                {p.thumbnail_url && (
                  <Image
                    src={p.thumbnail_url}
                    alt=""
                    fill
                    sizes="50vw"
                    className="scale-105 object-cover opacity-0 transition-[opacity,transform] duration-[1.2s] ease-[var(--ease-out-expo)] group-hover:scale-100 group-hover:opacity-40"
                    unoptimized={!canOptimizeImage(p.thumbnail_url)}
                  />
                )}
                <div className={`relative flex min-h-[44vh] flex-col justify-between p-[clamp(1.25rem,5vw,4rem)] ${i === 1 ? "md:items-end md:text-right" : ""}`}>
                  <span className="flex items-center gap-2 text-sm text-mute">
                    {i === 0 && <Icon className="size-3.5" aria-hidden />} {label} {i === 1 && <Icon className="size-3.5" aria-hidden />}
                  </span>
                  <span className="text-[clamp(2rem,4.5vw,4.5rem)] font-light leading-none tracking-[-0.045em] transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:-translate-y-2">
                    {p.title}
                  </span>
                </div>
              </Link>
            ) : (
              <span key={label} />
            ),
          )}
        </nav>
      )}
    </article>
  );
}
