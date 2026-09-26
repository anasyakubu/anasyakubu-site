import mongoose, { Schema } from "mongoose";

/**
 * Site-wide design & settings (one document). The website merges this over its
 * built-in defaults (client/src/theme/defaults.ts), so only changed values need
 * to be stored. The schema is intentionally flexible; the controller whitelists keys.
 */
const ThemeSettingsSchema = new Schema({ singleton: { type: String, default: "theme", unique: true } }, { strict: false, minimize: false, timestamps: true });

export const THEME_KEYS = ["siteName", "tagline", "logo", "logoLight", "mark", "favicon", "portrait", "profile", "colors", "fonts", "typography", "announcement", "header", "booking", "contactInfo", "socialLinks", "footer", "contactSubjects", "analytics", "motion", "seo"];
export const ThemeSettings = mongoose.model("ThemeSettings", ThemeSettingsSchema);
