import dynamic from "next/dynamic";
import { TextReveal } from "@/components/animations/text-reveal";
import { Reveal } from "@/components/animations/reveal";
import { SocialLinks } from "@/components/common/social-links";
import type { Profile, SocialLink } from "@/types/content";

// Form + validation libraries load as a separate chunk.
const ContactForm = dynamic(() => import("./contact-form").then((m) => m.ContactForm), {
  loading: () => <div className="min-h-[560px]" aria-busy="true" />,
});

/** /contact — the closing scene: the finale lens glows behind the page, the form sits on a glass panel. */
export function ContactSection({ profile, socials }: { profile: Profile; socials: SocialLink[] }) {
  const details = [
    profile.email && { k: "Email", v: profile.email, href: `mailto:${profile.email}` },
    profile.phone && { k: "Phone", v: profile.phone, href: `tel:${profile.phone.replace(/[^\d+]/g, "")}` },
    profile.location && { k: "Location", v: profile.location, href: null },
  ].filter((d): d is { k: string; v: string; href: string | null } => Boolean(d));

  return (
    <section aria-labelledby="contact-heading" className="relative pb-28 pt-36 sm:pt-44 lg:pb-40">
      <div className="container-cinema grid gap-16 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-6">
          <p className="eyebrow mb-6">Contact — The final scene</p>
          <TextReveal as="h1" id="contact-heading" mode="chars" mobileMode="words" className="h-display max-w-[10ch] [text-shadow:0_2px_40px_rgba(0,0,0,0.7)]">
            Let&apos;s Create Something Meaningful.
          </TextReveal>
          <Reveal>
            <p className="lead mt-10 max-w-sm !text-paper/75">
              Tell me about the story, the timeline and where it will live. I&apos;ll get back to you shortly.
            </p>
            {details.length > 0 && (
              <dl className="mt-12 max-w-sm space-y-5 border-t border-line pt-8">
                {details.map((d) => (
                  <div key={d.k}>
                    <dt className="text-sm text-mute">{d.k}</dt>
                    <dd className="mt-1">
                      {d.href ? (
                        <a href={d.href} className="link-underline -my-2 inline-block py-2">
                          {d.v}
                        </a>
                      ) : (
                        d.v
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
            <SocialLinks links={socials} className="mt-10" itemClassName="text-sm text-mute hover:text-paper" />
          </Reveal>
        </div>

        <Reveal className="lg:col-span-6">
          <div className="glass rounded-2xl p-6 sm:p-10">
            <ContactForm />
          </div>
        </Reveal>
      </div>
    </section>
  );
}
