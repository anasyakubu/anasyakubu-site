import mongoose, { Schema } from "mongoose";

/** Online bookings (consultations, project calls, product demos). */
const BookingSchema = new Schema({
  reference: { type: String, required: true, unique: true },
  type: { type: String, required: true }, typeLabel: { type: String, default: "" },
  service: { type: String, default: "" },
  date: { type: String, required: true, index: true },      // YYYY-MM-DD in `timezone`
  time: { type: String, required: true },                   // HH:mm in `timezone`
  startsAt: { type: Date, index: true },                    // the same moment in UTC
  timezone: { type: String, default: "Africa/Lagos" },
  durationMinutes: { type: Number, default: 30 },
  meetingMode: { type: String, default: "" },
  name: { type: String, required: true }, email: { type: String, required: true }, phone: { type: String, default: "" }, company: { type: String, default: "" },
  budget: { type: String, default: "" }, timeline: { type: String, default: "" }, message: { type: String, default: "" },
  status: { type: String, enum: ["pending", "confirmed", "completed", "cancelled"], default: "pending", index: true },
  adminNotes: { type: String, default: "" }, meetingLink: { type: String, default: "" },
  source: { type: String, default: "" }, ip: { type: String, default: "" },
}, { timestamps: true });

/** Newsletter subscribers. */
const SubscriberSchema = new Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  source: { type: String, default: "footer" },
  status: { type: String, enum: ["active", "unsubscribed"], default: "active" },
}, { timestamps: true });

/** One page view. Location comes from the IP address; kept for 13 months. */
const VisitSchema = new Schema({
  visitorId: { type: String, index: true }, sessionId: { type: String, index: true },
  path: { type: String, index: true }, title: String,
  referrer: String, referrerHost: { type: String, default: "" },
  utmSource: String, utmMedium: String, utmCampaign: String,
  ip: String, country: { type: String, default: "" }, countryName: { type: String, default: "" }, region: { type: String, default: "" }, city: { type: String, default: "" },
  device: String, browser: String, os: String, screen: String, language: String, timezone: String,
  isNewVisitor: { type: Boolean, default: false },
  durationSec: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now, index: { expires: 60 * 60 * 24 * 400 } },
}, { versionKey: false });

export const Booking = mongoose.model("Booking", BookingSchema);
export const Subscriber = mongoose.model("Subscriber", SubscriberSchema);
export const Visit = mongoose.model("Visit", VisitSchema);
