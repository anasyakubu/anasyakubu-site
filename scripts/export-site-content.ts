/** Regenerates server/src/seed/siteContent.ts from the website's built-in content. Run: npx tsx scripts/export-site-content.ts */
import { writeFileSync } from "node:fs";
import { DEFAULT_PAGES, DEFAULT_NAV } from "../client/src/content/defaultSite.ts";
import { DEFAULT_POSTS, DEFAULT_PROJECTS, DEFAULT_SERVICES } from "../client/src/content/defaultData.ts";

const pages = DEFAULT_PAGES.map((p, i) => ({ title: p.title, slug: p.slug, isHome: !!p.isHome, isPublished: p.isPublished, seo: p.seo, sections: p.sections, order: i }));
const nav = [...DEFAULT_NAV.header, ...DEFAULT_NAV.footerUseful, ...DEFAULT_NAV.footerResources].map(({ _id, ...n }) => { void _id; return n; });
const j = (v: unknown) => JSON.stringify(v, null, 2);
writeFileSync(new URL("../server/src/seed/siteContent.ts", import.meta.url), `/**
 * Portfolio starter content, generated from client/src/content/*.ts.
 * Loaded by \`npm run seed\`; after that, edit everything in the admin panel.
 * Regenerate with: npx tsx scripts/export-site-content.ts (from the repo root).
 */
/* eslint-disable */
export const SEED_PAGES: any[] = ${j(pages)};
export const SEED_NAV: any[] = ${j(nav)};
export const SEED_SERVICES: any[] = ${j(DEFAULT_SERVICES)};
export const SEED_PROJECTS: any[] = ${j(DEFAULT_PROJECTS)};
export const SEED_POSTS: any[] = ${j(DEFAULT_POSTS)};
`);
console.log(`${pages.length} pages, ${nav.length} links, ${DEFAULT_SERVICES.length} services, ${DEFAULT_PROJECTS.length} projects, ${DEFAULT_POSTS.length} posts`);
