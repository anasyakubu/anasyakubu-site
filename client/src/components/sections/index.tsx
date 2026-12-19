import type { ComponentType } from "react";
import type { PageSection } from "../../lib/types";
import type { SectionData } from "../site/ui";
import { Hero, PageHero } from "./Heroes";
import { Posts, Projects, Services } from "./Collections";
import { BookingSection, Contact, Cta, Experience, Faq, Features, GitHub, Logos, Marquee, Newsletter, Presence, Process, RichText, Split, Statement, Stats, TechStack, Testimonials } from "./Blocks";

/** Section type → renderer. Keep in sync with content/sections.ts. */
export const RENDERERS: Record<string, ComponentType<{ data: SectionData }>> = {
  hero: Hero, pageHero: PageHero, projects: Projects, posts: Posts, services: Services,
  split: Split, statement: Statement, marquee: Marquee, experience: Experience, features: Features, process: Process, techStack: TechStack, faq: Faq, richText: RichText,
  github: GitHub, presence: Presence, stats: Stats, testimonials: Testimonials, logos: Logos,
  cta: Cta, contact: Contact, booking: BookingSection, newsletter: Newsletter,
};

export function SectionList({ sections }: { sections: PageSection[] }) {
  return <>{sections.filter((s) => !s.hidden && RENDERERS[s.type]).map((s) => { const R = RENDERERS[s.type]; return <R key={s.id} data={s.data || {}} />; })}</>;
}
