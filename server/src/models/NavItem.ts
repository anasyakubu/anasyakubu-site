import mongoose, { Schema } from "mongoose";

const ChildSchema = new Schema({
  label: { type: String, required: true },
  href: { type: String, default: "#" },
}, { _id: false });

const NavItemSchema = new Schema({
  /** header = main menu, footerUseful / footerResources = the two footer link columns */
  menu: { type: String, enum: ["header", "footerUseful", "footerResources"], default: "header" },
  label: { type: String, required: true },
  href: { type: String, default: "" },
  children: { type: [ChildSchema], default: [] },
  order: { type: Number, default: 0 },
  isVisible: { type: Boolean, default: true },
}, { timestamps: true });

export const NavItem = mongoose.model("NavItem", NavItemSchema);
