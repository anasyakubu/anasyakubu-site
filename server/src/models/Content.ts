import mongoose, { Schema } from "mongoose";

/* Content collections managed in the admin panel. */

const Seo = { title: { type: String, default: "" }, description: { type: String, default: "" }, image: { type: String, default: "" } };
const opts = { timestamps: true, minimize: false } as const;

const PostSchema = new Schema({
  type: { type: String, enum: ["blog", "article"], default: "blog", index: true },
  title: { type: String, required: true, trim: true },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  excerpt: { type: String, default: "" },
  coverImage: { type: String, default: "" },
  body: { type: String, default: "" },
  category: { type: String, default: "", trim: true, index: true },
  tags: { type: [String], default: [] },
  authorName: { type: String, default: "" },
  authorRole: { type: String, default: "" },
  authorImage: { type: String, default: "" },
  readingMinutes: { type: Number, default: 1 },
  featured: { type: Boolean, default: false },
  status: { type: String, enum: ["draft", "published"], default: "draft", index: true },
  publishedAt: { type: Date, default: null, index: true },
  views: { type: Number, default: 0 },
  seo: Seo,
}, opts);
PostSchema.index({ title: "text", excerpt: "text", tags: "text" });

const ProjectSchema = new Schema({
  title: { type: String, required: true, trim: true },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  client: { type: String, default: "" }, industry: { type: String, default: "" }, year: { type: String, default: "" },
  services: { type: [String], default: [] },
  role: { type: String, default: "" },
  status: { type: String, enum: ["", "live", "building", "concept", "archived"], default: "" },
  repoUrl: { type: String, default: "" },
  summary: { type: String, default: "" },
  coverImage: { type: String, default: "" },
  gallery: { type: [{ image: String, caption: { type: String, default: "" }, _id: false }], default: [] },
  challenge: { type: String, default: "" }, solution: { type: String, default: "" }, results: { type: String, default: "" },
  metrics: { type: [{ value: String, label: String, _id: false }], default: [] },
  stack: { type: [String], default: [] },
  liveUrl: { type: String, default: "" },
  // Mobile apps: platform, app screens (screenshots, or mockups when screensFramed), store links, backdrop colour.
  platform: { type: String, enum: ["web", "mobile", "both"], default: "web" },
  screens: { type: [{ image: String, caption: { type: String, default: "" }, _id: false }], default: [] },
  screensFramed: { type: Boolean, default: false },
  appStoreUrl: { type: String, default: "" },
  playStoreUrl: { type: String, default: "" },
  brandColor: { type: String, default: "", trim: true },
  testimonial: { quote: { type: String, default: "" }, author: { type: String, default: "" }, role: { type: String, default: "" } },
  featured: { type: Boolean, default: false },
  isPublished: { type: Boolean, default: true },
  order: { type: Number, default: 0 },
  seo: Seo,
}, opts);

const ServiceSchema = new Schema({
  title: { type: String, required: true, trim: true },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  icon: { type: String, default: "sparkles" },
  summary: { type: String, default: "" }, body: { type: String, default: "" }, image: { type: String, default: "" },
  features: { type: [String], default: [] }, deliverables: { type: [String], default: [] },
  startingPrice: { type: String, default: "" }, duration: { type: String, default: "" },
  bookingType: { type: String, default: "consultation" },
  featured: { type: Boolean, default: false },
  isPublished: { type: Boolean, default: true },
  order: { type: Number, default: 0 },
  seo: Seo,
}, opts);

export const Post = mongoose.model("Post", PostSchema);
export const Project = mongoose.model("Project", ProjectSchema);
export const Service = mongoose.model("Service", ServiceSchema);
