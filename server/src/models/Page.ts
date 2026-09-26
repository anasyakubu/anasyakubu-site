import mongoose, { Schema } from "mongoose";

/**
 * A page is an ordered list of sections. Each section stores its type (which
 * renderer the website uses) and a free-form `data` object whose shape is
 * defined by the section library in client/src/content/sections.ts.
 */
const SectionSchema = new Schema({
  id: { type: String, required: true },
  type: { type: String, required: true },
  hidden: { type: Boolean, default: false },
  data: { type: Schema.Types.Mixed, default: {} },
}, { _id: false, minimize: false });

const PageSchema = new Schema({
  title: { type: String, required: true, trim: true },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  isHome: { type: Boolean, default: false },
  isPublished: { type: Boolean, default: true },
  seo: {
    title: { type: String, default: "" },
    description: { type: String, default: "" },
    image: { type: String, default: "" },
  },
  sections: { type: [SectionSchema], default: [] },
  order: { type: Number, default: 0 },
}, { timestamps: true, minimize: false });

export const Page = mongoose.model("Page", PageSchema);
