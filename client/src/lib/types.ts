/* Shared shapes used by the website and the admin panel. */

export interface BookingType { key: string; label: string; description: string; duration: number; icon: string }

export interface Theme {
  siteName: string;
  tagline: string;
  logo: string;          // optional image logo (empty = the mark + name, drawn in the site's own type)
  logoLight: string;     // optional image logo for dark mode
  mark: string;          // round avatar / symbol (logo, favicon, admin)
  favicon: string;
  portrait: string;      // the full illustration used in the hero and about sections
  profile: { name: string; shortName: string; role: string; location: string; available: boolean; availabilityText: string; github: string; resumeUrl: string; email: string };
  colors: { primary: string; sun: string; rose: string; wine: string; paper: string; night: string };
  fonts: { heading: string; body: string; mono: string };
  typography: { baseSize: number; headingWeight: string; radius: number; italicAccent: boolean };
  announcement: { show: boolean; label: string; text: string; href: string };
  header: { ctaLabel: string; ctaHref: string; secondaryLabel: string; secondaryHref: string };
  booking: {
    enabled: boolean; title: string; intro: string;
    types: BookingType[]; meetingModes: string[]; budgets: string[]; timelines: string[];
    timezone: string; workingDays: number[]; startHour: number; endHour: number; slotMinutes: number;
    leadHours: number; maxDaysAhead: number; blockedDates: string[];
    successTitle: string; successMessage: string;
  };
  contactInfo: { email: string; supportEmail: string; phone: string; hours: string; address: string; mapEmbedUrl: string; whatsapp: string };
  socialLinks: { x: string; linkedin: string; instagram: string; github: string; facebook: string; youtube: string; dribbble: string };
  footer: { about: string; copyright: string; showNewsletter: boolean; newsletterTitle: string; newsletterText: string };
  contactSubjects: string[];
  analytics: { enabled: boolean; respectDoNotTrack: boolean };
  motion: { reveal: boolean };
  seo: { metaDescription: string; titleSuffix: string; ogImage: string };
}

export interface NavChild { label: string; href: string }
export interface NavItem { _id: string; menu: "header" | "footerUseful" | "footerResources"; label: string; href: string; children: NavChild[]; order: number; isVisible: boolean }
export interface NavData { header: NavItem[]; footerUseful: NavItem[]; footerResources: NavItem[] }

export interface PageSection { id: string; type: string; hidden?: boolean; data: Record<string, any> }
export interface Page {
  _id?: string; title: string; slug: string; isHome?: boolean; isPublished: boolean;
  seo: { title?: string; description?: string; image?: string };
  sections: PageSection[]; order?: number; updatedAt?: string;
}

export interface Seo { title?: string; description?: string; image?: string }

export interface Post {
  _id?: string; type: "blog" | "article"; title: string; slug: string; excerpt: string; coverImage: string; body: string;
  category: string; tags: string[]; authorName: string; authorRole: string; authorImage: string;
  readingMinutes?: number; featured: boolean; status: "draft" | "published"; publishedAt: string; views?: number; seo: Seo; updatedAt?: string;
}

export interface Project {
  _id?: string; title: string; slug: string; client: string; industry: string; year: string; services: string[];
  role: string; status: "" | "live" | "building" | "concept" | "archived"; repoUrl: string;
  summary: string; coverImage: string; gallery: { image: string; caption: string }[];
  challenge: string; solution: string; results: string; metrics: { value: string; label: string }[]; stack: string[];
  liveUrl: string; testimonial: { quote: string; author: string; role: string };
  /** "web" (default), "mobile" or "both". Mobile projects can show their app screens in phones. */
  platform?: "web" | "mobile" | "both";
  /** App screenshots, or finished mockups when screensFramed is on. */
  screens?: { image: string; caption: string }[];
  screensFramed?: boolean;
  appStoreUrl?: string; playStoreUrl?: string;
  /** Backdrop colour behind the phones, e.g. #0F5B31. */
  brandColor?: string;
  featured: boolean; isPublished: boolean; order?: number; seo: Seo;
}

export interface Service {
  _id?: string; title: string; slug: string; icon: string; summary: string; body: string; image: string;
  features: string[]; deliverables: string[]; startingPrice: string; duration: string; bookingType: string;
  featured: boolean; isPublished: boolean; order?: number; seo: Seo;
}

export type BookingStatus = "pending" | "confirmed" | "completed" | "cancelled";
export interface Booking {
  _id: string; reference: string; type: string; typeLabel: string; service: string; date: string; time: string; timezone: string;
  durationMinutes: number; meetingMode: string; name: string; email: string; phone: string; company: string;
  budget: string; timeline: string; message: string; status: BookingStatus; adminNotes: string; meetingLink: string; createdAt: string;
}

export interface Message {
  _id: string; name: string; email: string; phone: string; company: string; subject: string; service: string; budget: string;
  message: string; status: "new" | "read" | "responded"; createdAt: string;
}

export interface Subscriber { _id: string; email: string; source: string; status: "active" | "unsubscribed"; createdAt: string }

export interface Visit {
  _id: string; visitorId: string; sessionId: string; path: string; title: string; referrer: string; referrerHost: string;
  ip: string; country: string; countryName: string; region: string; city: string; device: string; browser: string; os: string;
  language: string; timezone: string; screen: string; utmSource: string; durationSec: number; isNewVisitor: boolean; createdAt: string;
}

export interface MediaAsset {
  _id: string; url: string; key: string; originalName: string; altText: string; folder: string; mimeType: string;
  sizeBytes: number; width: number; height: number; providerDriver: string; createdAt: string;
}

export interface StorageProvider {
  _id: string; name: string; driver: "local" | "ftp" | "s3" | "cloudinary"; isActive: boolean; optimizeImages: boolean;
  maxImageWidth: number; config: Record<string, any>; lastTestedAt?: string; lastTestOk?: boolean; lastTestMessage?: string;
}

export interface AdminUserRow { _id: string; name: string; email: string; role: "superadmin" | "editor"; isActive: boolean }
