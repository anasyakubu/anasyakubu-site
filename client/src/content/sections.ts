/**
 * The section library. Every page is a list of these; the admin form for each
 * is generated from `fields`. Add a type here + a renderer in
 * components/sections/index.tsx and it appears in the page builder.
 */
import { f, type FieldDef } from "./registry";

export interface SectionDef {
  type: string;
  label: string;
  description: string;
  icon: string;
  group: "Heroes" | "Content" | "Collections" | "Social proof" | "Conversion";
  fields: FieldDef[];
  defaults: Record<string, any>;
}

const btn = (p: string, label: string): FieldDef[] => [f.text(`${p}Label`, `${label} — label`), f.link(`${p}Href`, `${label} — link`, "A page (/work), #anchor, full URL, or /book?type=intro")];
const head = (withIntro = true): FieldDef[] => [
  f.text("eyebrow", "Small label above the title"),
  f.text("title", "Title"),
  f.text("titleAccent", "Title — highlighted words", "Shown after the title with the marker highlight, e.g. “beyond the interface.”"),
  ...(withIntro ? [f.textarea("intro", "Introduction")] : []),
];

export const STYLE_FIELDS: FieldDef[] = [
  f.select("_bg", "Background", ["auto", "paper", "subtle", "ink", "green", "sun"]),
  f.select("_spacing", "Spacing", ["normal", "compact", "roomy", "flush-top"]),
  f.text("_anchor", "Anchor id", "Lets links jump here, e.g. stack → /about#stack"),
];

const defs: SectionDef[] = [
  /* ------------------------------------------------------------------ heroes */
  {
    type: "hero", group: "Heroes", icon: "sparkles", label: "Home hero",
    description: "Full-screen opening: a 3D room lined with your projects that you fly into as you scroll — or your portrait with orbiting cards.",
    fields: [...head(false), f.select("style", "Style", ["tunnel", "portrait"], "Tunnel: a 3D room lined with project covers and stickers. Portrait: your illustration with cards orbiting it."), f.textarea("text", "Text"), ...btn("primary", "Main button"), ...btn("secondary", "Second button"),
      f.image("image", "Portrait / illustration", "Transparent PNG works best"), f.bool("showAvailability", "Show the availability badge (from Design & Settings → Profile)"),
      f.list("stickers", "Floating stickers", [f.text("label", "Label"), f.select("color", "Colour", ["sun", "rose", "green", "paper"]), f.icon("icon", "Icon")], "label"),
      f.list("stats", "Stats", [f.text("value", "Value"), f.text("label", "Label")], "value")],
    defaults: { eyebrow: "Backend · Cloud · Software", title: "I build software that works", titleAccent: "beyond the interface.", text: "", primaryLabel: "View projects", primaryHref: "/work", secondaryLabel: "Let's work together", secondaryHref: "/contact", image: "/brand/me.png", showAvailability: true, stickers: [], stats: [], style: "tunnel" },
  },
  {
    type: "pageHero", group: "Heroes", icon: "heading", label: "Page header",
    description: "Title area for inner pages, with optional buttons and an image or illustration on the right.",
    fields: [...head(false), f.textarea("text", "Text"), ...btn("primary", "Main button"), ...btn("secondary", "Second button"),
      f.select("align", "Alignment", ["left", "center"]), f.image("image", "Image (optional, shown on the right)")],
    defaults: { eyebrow: "", title: "Page title", titleAccent: "", text: "", primaryLabel: "", primaryHref: "", secondaryLabel: "", secondaryHref: "", align: "left", image: "" },
  },
  /* ------------------------------------------------------------- collections */
  {
    type: "projects", group: "Collections", icon: "briefcase", label: "Projects",
    description: "Your work from Admin → Projects — showcase (expanding panels), a card grid or an index with hover previews, with optional category filters.",
    fields: [...head(), f.select("layout", "Layout", ["showcase", "grid", "index"]), f.bool("featuredOnly", "Only featured projects"), f.number("limit", "Maximum to show", "0 = all"), f.bool("showFilters", "Show category filters"), ...btn("button", "Button under the list")],
    defaults: { eyebrow: "Selected work", title: "Things I've", titleAccent: "designed & built.", intro: "", layout: "showcase", featuredOnly: false, limit: 0, showFilters: false, buttonLabel: "", buttonHref: "" },
  },
  {
    type: "posts", group: "Collections", icon: "newspaper", label: "Writing",
    description: "Posts from Admin → Writing. “Full index” adds search, tabs, topics and paging.",
    fields: [...head(), f.select("mode", "Mode", ["latest", "index"]), f.select("type", "Show", ["all", "blog", "article"]), f.text("category", "Only this topic (optional)"), f.number("limit", "How many (latest) / per page (index)"), ...btn("button", "Button under the list")],
    defaults: { eyebrow: "Writing", title: "Notes from", titleAccent: "the terminal.", intro: "", mode: "latest", type: "all", category: "", limit: 3, buttonLabel: "", buttonHref: "" },
  },
  {
    type: "services", group: "Collections", icon: "layers", label: "Services",
    description: "What you offer, from Admin → Services — as cards or a detailed list.",
    fields: [...head(), f.select("layout", "Layout", ["cards", "list"]), f.bool("featuredOnly", "Only featured services"), f.number("limit", "Maximum to show", "0 = all"), ...btn("button", "Button under the list")],
    defaults: { eyebrow: "What I do", title: "How I can", titleAccent: "help.", intro: "", layout: "cards", featuredOnly: false, limit: 0, buttonLabel: "", buttonHref: "" },
  },
  /* ----------------------------------------------------------------- content */
  {
    type: "split", group: "Content", icon: "layout-panel-left", label: "Image + text",
    description: "Text with an image beside it, optional checklist, stats and buttons.",
    fields: [...head(false), f.rich("body", "Text"), f.textarea("points", "Checklist", "One item per line"), f.image("image", "Image"), f.text("imageCaption", "Sticker on the image (optional)"),
      f.bool("reverse", "Image on the left"), f.select("imageStyle", "Image style", ["card", "cutout"]), f.list("stats", "Stats (optional)", [f.text("value", "Value"), f.text("label", "Label")], "value"), ...btn("primary", "Main button"), ...btn("secondary", "Second button")],
    defaults: { eyebrow: "", title: "Title", titleAccent: "", body: "<p>Text.</p>", points: "", image: "/brand/me.png", imageCaption: "", reverse: false, imageStyle: "card", stats: [], primaryLabel: "", primaryHref: "", secondaryLabel: "", secondaryHref: "" },
  },
  {
    type: "statement", group: "Content", icon: "quote", label: "Big statement",
    description: "One large sentence — a manifesto, a philosophy or a mission — with optional highlighted words.",
    fields: [f.text("eyebrow", "Small label"), f.textarea("text", "Statement", "Wrap words in *asterisks* to highlight them"), f.text("attribution", "Attribution (optional)")],
    defaults: { eyebrow: "Philosophy", text: "Technology should *solve problems* — not the other way round.", attribution: "" },
  },
  {
    type: "marquee", group: "Content", icon: "move-horizontal", label: "Scrolling words",
    description: "A slow, endless ticker of words — skills, tools or values.",
    fields: [f.textarea("items", "Words", "One per line"), f.select("speed", "Speed", ["slow", "normal", "fast"]), f.bool("reverse", "Scroll the other way")],
    defaults: { items: "TypeScript\nNode.js\nAWS\nMongoDB\nReact", speed: "normal", reverse: false },
  },
  {
    type: "experience", group: "Content", icon: "route", label: "Experience timeline",
    description: "Roles, education or milestones as a timeline.",
    fields: [...head(), f.list("items", "Entries", [f.text("role", "Role / title"), f.text("org", "Organisation"), f.text("period", "Period", "e.g. Jan 2024 – Present"), f.text("location", "Location / type"), f.textarea("text", "Summary"), f.textarea("points", "Highlights", "One per line"), f.bool("current", "Current")], "role")],
    defaults: { eyebrow: "Experience", title: "Where I've", titleAccent: "been building.", intro: "", items: [] },
  },
  {
    type: "features", group: "Content", icon: "layout-grid", label: "Feature cards",
    description: "Cards with an icon, title and text — principles, skills, values.",
    fields: [...head(), f.select("columns", "Columns", ["2", "3", "4"]), f.select("style", "Style", ["cards", "minimal", "numbered"]),
      f.list("items", "Cards", [f.icon("icon", "Icon"), f.text("title", "Title"), f.textarea("text", "Text"), f.link("href", "Link (optional)")], "title")],
    defaults: { eyebrow: "", title: "Principles", titleAccent: "", intro: "", columns: "3", style: "cards", items: [{ icon: "sparkles", title: "An idea", text: "Explain it in a sentence.", href: "" }] },
  },
  {
    type: "process", group: "Content", icon: "list-ordered", label: "Process steps",
    description: "Numbered steps showing how you work.",
    fields: [...head(), f.list("steps", "Steps", [f.text("title", "Title"), f.textarea("text", "Text")], "title")],
    defaults: { eyebrow: "How I work", title: "From idea", titleAccent: "to production.", intro: "", steps: [{ title: "Problem", text: "" }] },
  },
  {
    type: "techStack", group: "Content", icon: "cpu", label: "Tech stack",
    description: "Groups of technologies shown as tags.",
    fields: [...head(), f.bool("showOrbit", "Show the 3D orbit of every technology"), f.list("groups", "Groups", [f.icon("icon", "Icon"), f.text("title", "Group"), f.textarea("items", "Technologies", "One per line")], "title")],
    defaults: { eyebrow: "Tech stack", title: "Tools I", titleAccent: "reach for.", intro: "", showOrbit: true, groups: [] },
  },
  {
    type: "faq", group: "Content", icon: "messages-square", label: "FAQ",
    description: "Questions and expandable answers.",
    fields: [...head(), f.list("items", "Questions", [f.text("q", "Question"), f.textarea("a", "Answer")], "q")],
    defaults: { eyebrow: "FAQ", title: "Questions,", titleAccent: "answered.", intro: "", items: [] },
  },
  {
    type: "richText", group: "Content", icon: "text", label: "Text",
    description: "Free-form formatted text for longer content.",
    fields: [f.text("eyebrow", "Small label"), f.text("title", "Title"), f.rich("body", "Text"), f.select("width", "Width", ["narrow", "wide"])],
    defaults: { eyebrow: "", title: "", body: "<p>Write here.</p>", width: "narrow" },
  },
  /* ------------------------------------------------------------ social proof */
  {
    type: "github", group: "Social proof", icon: "github", label: "GitHub activity",
    description: "Live GitHub profile stats, the contribution calendar and your latest repositories.",
    fields: [...head(), f.text("username", "GitHub username", "Leave empty to use the one in Design & Settings → Profile"), f.bool("showCalendar", "Show the contribution calendar"), f.bool("showRepos", "Show latest repositories"), f.number("repoCount", "How many repositories")],
    defaults: { eyebrow: "Open source", title: "Shipping in", titleAccent: "public.", intro: "", username: "", showCalendar: true, showRepos: true, repoCount: 6 },
  },
  {
    type: "presence", group: "Social proof", icon: "globe", label: "World map",
    description: "A dotted world map with pins — where you're based and where you work with people — plus a few facts.",
    fields: [...head(), f.list("pins", "Pins", [f.text("label", "Label"), f.text("text", "Detail (optional)"), f.number("lat", "Latitude", "e.g. 12.0 for Kano"), f.number("lng", "Longitude", "e.g. 8.52 for Kano"), f.bool("home", "Home base")], "label"),
      f.list("stats", "Facts", [f.text("value", "Value"), f.text("label", "Label")], "value")],
    defaults: { eyebrow: "Remote, worldwide", title: "Based in Kano.", titleAccent: "Working wherever you are.", intro: "", pins: [{ label: "Kano, Nigeria", text: "Home base, West Africa Time (UTC+1)", lat: 12.0, lng: 8.52, home: true }], stats: [] },
  },
  {
    type: "stats", group: "Social proof", icon: "chart-column", label: "Numbers",
    description: "Big numbers in a row.",
    fields: [f.text("eyebrow", "Small label"), f.text("title", "Title (optional)"), f.list("items", "Numbers", [f.text("value", "Value"), f.text("label", "Label")], "value")],
    defaults: { eyebrow: "", title: "", items: [{ value: "200+", label: "Users" }] },
  },
  {
    type: "testimonials", group: "Social proof", icon: "message-square-quote", label: "Testimonials",
    description: "What people say — a large rotating quote or a grid.",
    fields: [...head(false), f.select("layout", "Layout", ["carousel", "grid"]),
      f.list("items", "Testimonials", [f.textarea("quote", "Quote"), f.text("author", "Name"), f.text("role", "Role"), f.text("company", "Company"), f.image("image", "Photo (optional)")], "author")],
    defaults: { eyebrow: "Kind words", title: "What people", titleAccent: "say.", layout: "carousel", items: [] },
  },
  {
    type: "logos", group: "Social proof", icon: "building-2", label: "Logo strip",
    description: "Organisations, communities or technologies as logos.",
    fields: [f.text("title", "Title"), f.select("style", "Style", ["row", "marquee"]), f.bool("grayscale", "Show in grey until hovered"),
      f.list("logos", "Logos", [f.image("image", "Logo"), f.text("name", "Name"), f.link("url", "Link (optional)")], "name")],
    defaults: { title: "Worked with", style: "row", grayscale: true, logos: [] },
  },
  /* -------------------------------------------------------------- conversion */
  {
    type: "cta", group: "Conversion", icon: "megaphone", label: "Call to action",
    description: "A bold banner inviting visitors to get in touch.",
    fields: [...head(false), f.textarea("text", "Text"), ...btn("primary", "Main button"), ...btn("secondary", "Second button"), f.select("style", "Colour", ["sun", "green", "ink", "rose"]), f.bool("showPortrait", "Show the illustration"), f.text("note", "Small note under the buttons")],
    defaults: { eyebrow: "", title: "Have an idea?", titleAccent: "Let's turn it into a working system.", text: "", primaryLabel: "Get in touch", primaryHref: "/contact", secondaryLabel: "Book a call", secondaryHref: "/book", style: "sun", showPortrait: true, note: "" },
  },
  {
    type: "contact", group: "Conversion", icon: "mail", label: "Contact & message form",
    description: "Contact details and a message form that lands in Admin → Messages.",
    fields: [...head(), f.bool("showForm", "Show the message form"), f.text("formTitle", "Form title"), f.bool("showMap", "Show a map")],
    defaults: { eyebrow: "Contact", title: "Let's", titleAccent: "talk.", intro: "", showForm: true, formTitle: "Send a message", showMap: false },
  },
  {
    type: "booking", group: "Conversion", icon: "calendar-check", label: "Online booking",
    description: "Step-by-step booking: topic → date & time → details. Bookings land in Admin → Bookings.",
    fields: [...head(), f.text("types", "Only offer these booking types (optional)", "Comma-separated keys from Design & Settings → Booking, e.g. intro,project")],
    defaults: { eyebrow: "Book a call", title: "Pick a time", titleAccent: "that suits you.", intro: "", types: "" },
  },
  {
    type: "newsletter", group: "Conversion", icon: "send", label: "Newsletter signup",
    description: "Email signup box. Subscribers appear in Admin → Subscribers.",
    fields: [...head(false), f.textarea("text", "Text"), f.text("buttonLabel", "Button label")],
    defaults: { eyebrow: "Newsletter", title: "New posts,", titleAccent: "in your inbox.", text: "Occasional notes on backend, cloud and shipping real products.", buttonLabel: "Subscribe" },
  },
];

const registry = new Map(defs.map((d) => [d.type, d]));
export const SECTION_DEFS = defs;
export const SECTION_GROUPS: SectionDef["group"][] = ["Heroes", "Collections", "Content", "Social proof", "Conversion"];
export const getSectionDef = (type: string) => registry.get(type);

export function newSectionId() {
  return `s_${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-3)}`;
}
