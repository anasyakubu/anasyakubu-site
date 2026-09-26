import mongoose, { Schema } from "mongoose";

/** Messages from the contact form (Admin → Messages). */
const ContactSubmissionSchema = new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true },
  phone: { type: String, default: "" },
  company: { type: String, default: "" },
  subject: { type: String, default: "" },
  service: { type: String, default: "" },
  budget: { type: String, default: "" },
  message: { type: String, required: true },
  status: { type: String, enum: ["new", "read", "responded"], default: "new", index: true },
  ip: { type: String, default: "" },
}, { timestamps: true });

export const ContactSubmission = mongoose.model("ContactSubmission", ContactSubmissionSchema);
