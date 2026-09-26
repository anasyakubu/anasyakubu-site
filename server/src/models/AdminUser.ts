import mongoose, { Schema } from "mongoose";

const AdminUserSchema = new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ["superadmin", "editor"], default: "editor" },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

export const AdminUser = mongoose.model("AdminUser", AdminUserSchema);
