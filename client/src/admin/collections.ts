/**
 * Admin definitions for the content collections. The list screen and the
 * editor are generated from these (see pages/CollectionManager.tsx).
 */
import { f, type FieldDef } from "../content/registry";
import { readingMinutes } from "../content/collections";

export interface CollectionConfig {
  key: string;
  endpoint: string;
  title: string;
  singular: string;
  description: string;
  titleKey: string;
  imageKey?: string;
  imageFit?: "cover" | "contain";
  publicPath?: (x: any) => string;
  subtitle: (x: any) => string;
  publish: { key: string; on: any; off: any; onLabel: string; offLabel: string };
  featuredKey?: string;
  sortable?: boolean;
  seo?: boolean;
  tabs?: { label: string; test: (x: any) => boolean }[];
  main: FieldDef[];
  side: FieldDef[];
  empty: Record<string, any>;
  stats?: (x: any) => string;
  toForm?: (x: any) => any;
  fromForm?: (x: any) => any;
}

const seo = { title: "", description: "", image: "" };

export const COLLECTIONS: Record<string, CollectionConfig> = {
  posts: {
    key: "posts", endpoint: "/admin/posts", title: "Writing", singular: "post",
    description: "Blog posts and long-form articles with code blocks and images. Drafts stay private until you publish.",
    titleKey: "title", imageKey: "coverImage", publicPath: (x) => `/writing/${x.slug}`, seo: true, featuredKey: "featured",
    subtitle: (x) => [x.type === "article" ? "Article" : "Blog", x.category, x.publishedAt ? new Date(x.publishedAt).toLocaleDateString() : ""].filter(Boolean).join(" · "),
    stats: (x) => `${x.views || 0} views · ${readingMinutes(x.body)} min read`,
    publish: { key: "status", on: "published", off: "draft", onLabel: "Published", offLabel: "Draft" },
    tabs: [{ label: "All", test: () => true }, { label: "Blog", test: (x) => x.type === "blog" }, { label: "Articles", test: (x) => x.type === "article" }, { label: "Drafts", test: (x) => x.status === "draft" }],
    main: [f.text("title", "Title"), f.textarea("excerpt", "Excerpt", "One or two sentences shown on cards and in search results"), f.rich("body", "Content")],
    side: [f.select("type", "Type", ["blog", "article"]), f.text("slug", "Link name", "Leave empty to create it from the title"), f.text("category", "Topic", "e.g. Backend, Cloud, AI"), f.tags("tags", "Tags"),
      f.image("coverImage", "Cover image"), f.text("publishedAt", "Publish date", "YYYY-MM-DD — future dates stay hidden until then"),
      f.bool("featured", "Feature this post"), f.text("authorName", "Author"), f.text("authorRole", "Author role"), f.image("authorImage", "Author photo")],
    toForm: (x) => ({ ...x, publishedAt: x.publishedAt ? String(x.publishedAt).slice(0, 10) : "" }),
    empty: { type: "blog", title: "", slug: "", excerpt: "", body: "<p></p>", category: "", tags: [], coverImage: "", authorName: "Anas Yakubu", authorRole: "Backend & Cloud Engineer", authorImage: "/brand/mark-128.png", featured: false, status: "draft", publishedAt: "", seo },
  },
  projects: {
    key: "projects", endpoint: "/admin/projects", title: "Projects", singular: "project",
    description: "Your projects and case studies. Drag to set their order; featured ones appear on the home page.",
    titleKey: "title", imageKey: "coverImage", publicPath: (x) => `/work/${x.slug}`, sortable: true, seo: true, featuredKey: "featured",
    subtitle: (x) => [x.platform === "mobile" ? "Mobile app" : x.platform === "both" ? "Web + mobile" : "", x.industry, x.client, x.year, x.status].filter(Boolean).join(" · "),
    publish: { key: "isPublished", on: true, off: false, onLabel: "Published", offLabel: "Hidden" },
    main: [f.text("title", "Project title"), f.textarea("summary", "Summary"), f.rich("challenge", "The problem"), f.rich("solution", "What I built"), f.rich("results", "Outcome"),
      f.list("metrics", "Key results", [f.text("value", "Value", "e.g. +45%"), f.text("label", "Label")], "value"),
      f.list("screens", "App screens", [f.image("image", "Screenshot or mockup"), f.text("caption", "Caption", "e.g. Home, Checkout")], "caption", "For mobile apps. Upload phone screenshots in order; the first one leads. With no cover image, the first three become the cover."),
      f.bool("screensFramed", "These images already include the phone (mockups)", "Leave off for plain screenshots: the site draws the phone frame around them."),
      f.list("gallery", "Gallery", [f.image("image", "Image"), f.text("caption", "Caption")], "caption"),
      f.textarea("testimonialQuote", "Client quote (optional)"), f.text("testimonialAuthor", "Quote by"), f.text("testimonialRole", "Their role")],
    side: [f.text("slug", "Link name"), f.select("platform", "Type", ["web", "mobile", "both"], "Mobile apps get phone frames, app screens and store buttons.", { web: "Website / web app", mobile: "Mobile app", both: "Web + mobile app" }), f.image("coverImage", "Cover image", "Optional for mobile apps: without one, the app screens are shown in phones."), f.select("status", "Status", ["live", "building", "concept", "archived", ""]), f.text("industry", "Category", "Used for the filters, e.g. SaaS, AI & Dev tools"), f.text("client", "Context / organisation"), f.text("role", "My role"), f.text("year", "Year"),
      f.tags("services", "Tags"), f.tags("stack", "Tech stack"), f.link("liveUrl", "Live link"), f.link("appStoreUrl", "App Store link"), f.link("playStoreUrl", "Google Play link"), f.text("brandColor", "Phone backdrop colour", "Hex colour behind the phones, e.g. #0F5B31. Empty uses the site grey."), f.link("repoUrl", "Source code (GitHub)"), f.bool("featured", "Show on the home page")],
    toForm: (x) => ({ ...x, testimonialQuote: x.testimonial?.quote || "", testimonialAuthor: x.testimonial?.author || "", testimonialRole: x.testimonial?.role || "" }),
    fromForm: ({ testimonialQuote, testimonialAuthor, testimonialRole, ...x }) => ({ ...x, testimonial: { quote: testimonialQuote || "", author: testimonialAuthor || "", role: testimonialRole || "" } }),
    empty: { title: "", slug: "", client: "", industry: "SaaS", year: String(new Date().getFullYear()), services: [], role: "", status: "building", repoUrl: "", summary: "", coverImage: "", gallery: [], challenge: "", solution: "", results: "", metrics: [], stack: [], liveUrl: "", platform: "web", screens: [], screensFramed: false, appStoreUrl: "", playStoreUrl: "", brandColor: "", testimonial: { quote: "", author: "", role: "" }, featured: false, isPublished: true, seo },
  },
  services: {
    key: "services", endpoint: "/admin/services", title: "Services", singular: "service",
    description: "What you offer. Each service gets its own page with a “Book a call about this” button.",
    titleKey: "title", imageKey: "image", publicPath: (x) => `/services/${x.slug}`, sortable: true, seo: true, featuredKey: "featured",
    subtitle: (x) => [x.startingPrice, x.duration].filter(Boolean).join(" · "),
    publish: { key: "isPublished", on: true, off: false, onLabel: "Published", offLabel: "Hidden" },
    main: [f.text("title", "Title"), f.textarea("summary", "Summary"), f.rich("body", "Details"), f.tags("features", "What's included"), f.tags("deliverables", "Deliverables")],
    side: [f.text("slug", "Link name"), f.icon("icon", "Icon"), f.image("image", "Image"), f.text("startingPrice", "Starting price (optional)", "e.g. From $500"), f.text("duration", "Typical timeline"),
      f.text("bookingType", "Booking type", "Which booking option the button opens, e.g. project, cloud, api-review"), f.bool("featured", "Show on the home page")],
    empty: { title: "", slug: "", icon: "sparkles", summary: "", body: "", image: "", features: [], deliverables: [], startingPrice: "", duration: "", bookingType: "project", featured: false, isPublished: true, seo },
  },

};
