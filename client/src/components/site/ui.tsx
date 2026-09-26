import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { assetUrl } from "../../lib/api";
import { cx, lines } from "../../lib/utils";
import { useTheme } from "../../theme/ThemeContext";
import { Icon } from "../ui/Icon";

/** CMS image with lazy loading and a branded fallback when missing or broken. */
export function Img({ src, alt = "", className, style, eager }: { src?: string; alt?: string; className?: string; style?: CSSProperties; eager?: boolean }) {
  const [broken, setBroken] = useState(false);
  const url = assetUrl(src);
  useEffect(() => setBroken(false), [url]);
  if (!url || broken) {
    return (
      <span role={alt ? "img" : undefined} aria-label={alt || undefined} style={style} className={cx("grain flex items-center justify-center bg-sunken", className)}>
        <img src="/brand/mark.png" alt="" className="h-12 w-12 rounded-full opacity-60 grayscale" />
      </span>
    );
  }
  return <img src={url} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" onError={() => setBroken(true)} className={className} style={style} />;
}

const isExternal = (h: string) => /^(https?:)?\/\//i.test(h) || /^(mailto|tel|sms|whatsapp):/i.test(h);

/** Internal links use the router, external ones open in a new tab. */
export function SmartLink({ href, className, children, onClick, ariaLabel }: { href?: string; className?: string; children: ReactNode; onClick?: () => void; ariaLabel?: string }) {
  const h = (href || "").trim();
  if (!h) return <span className={className}>{children}</span>;
  if (h.startsWith("/") && !h.startsWith("//")) return <Link to={h} className={className} onClick={onClick} aria-label={ariaLabel}>{children}</Link>;
  if (isExternal(h)) return <a href={h} className={className} onClick={onClick} aria-label={ariaLabel} {...(/^https?:|^\/\//.test(h) ? { target: "_blank", rel: "noreferrer" } : {})}>{children}</a>;
  return <a href={h} className={className} onClick={onClick} aria-label={ariaLabel}>{children}</a>;
}

export const Arrow = ({ className }: { className?: string }) => (
  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden className={cx("shrink-0 transition-transform duration-200 group-hover:translate-x-0.5", className)}>
    <path d="M2 7h10M7.5 2.5 12 7l-4.5 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Two buttons (primary + secondary); empty labels are skipped. */
export function Buttons({ primary, secondary, className, brand }: { primary?: [string?, string?]; secondary?: [string?, string?]; tone?: string; className?: string; brand?: boolean }) {
  const items = [primary, secondary].filter((b): b is [string, string] => !!b && !!b[0]?.trim());
  if (!items.length) return null;
  return (
    <div className={cx("flex flex-wrap gap-3", className)}>
      {items.map(([label, href], i) => <SmartLink key={i} href={href || "#"} className={cx("group", i === 0 ? (brand ? "dl-btn-sun" : "dl-btn-primary") : "dl-btn-secondary")}>{label}{i === 0 && <Arrow />}</SmartLink>)}
    </div>
  );
}

/** Title with a marker-highlighted accent: "I build software" + "beyond the interface." */
export function Title({ title, accent, as = "h2", className }: { title?: string; accent?: string; as?: "h1" | "h2" | "h3"; className?: string; dark?: boolean }) {
  if (!title && !accent) return null;
  const H = as;
  return (
    <H className={cx(as === "h1" ? "dl-h1" : as === "h2" ? "dl-h2" : "text-2xl", className)}>
      {title && lines(title)}{title && accent ? " " : ""}{accent && <span className="dl-accent">{lines(accent)}</span>}
    </H>
  );
}

export function SectionHead({ eyebrow, title, accent, intro, align = "left", action, className }: { eyebrow?: string; title?: string; accent?: string; intro?: ReactNode; align?: "left" | "center"; dark?: boolean; action?: ReactNode; className?: string }) {
  if (!eyebrow && !title && !accent && !intro && !action) return null;
  return (
    <div className={cx("dl-reveal mb-12 flex flex-col gap-6 lg:mb-16", align === "center" ? "items-center text-center" : "lg:flex-row lg:items-end lg:justify-between", className)}>
      <div className="max-w-3xl space-y-5">
        {eyebrow && <p className="dl-eyebrow">{eyebrow}</p>}
        <Title title={title} accent={accent} />
        {intro && (typeof intro === "string" ? <p className={cx("dl-lead", align === "center" && "mx-auto")}>{intro}</p> : intro)}
      </div>
      {action}
    </div>
  );
}

export type SectionData = Record<string, any>;
/** Section backgrounds from the page builder's Appearance tab. Old values (white/subtle/dark) still work. */
const TONE: Record<string, string> = { white: "", paper: "", subtle: "tone-subtle", dark: "tone-ink", ink: "tone-ink", green: "tone-green", sun: "tone-sun" };
const SPACING: Record<string, string> = { normal: "py-20 lg:py-28", compact: "py-12 lg:py-16", roomy: "py-28 lg:py-40", "flush-top": "pb-20 pt-4 lg:pb-28" };

/** Wraps every section: background tone, spacing and anchor come from the Appearance tab. */
export function Section({ data, fallbackBg = "paper", className, children, grain }: { data: SectionData; fallbackBg?: string; className?: string; children: ReactNode; grain?: boolean }) {
  const bg = !data._bg || data._bg === "auto" ? fallbackBg : data._bg;
  const tone = TONE[bg] ?? "";
  return (
    <section id={data._anchor || undefined} data-tone={bg} className={cx("relative overflow-hidden", tone, (grain || tone) && "grain", SPACING[data._spacing] || SPACING.normal, className)}>
      <div className="relative z-[2]">{children}</div>
    </section>
  );
}
export const isDark = (data: SectionData, fallback = "paper") => ["dark", "ink", "green"].includes(!data._bg || data._bg === "auto" ? fallback : data._bg);

export function Rich({ html, className }: { html?: string; className?: string }) {
  if (!html) return null;
  return <div className={cx("dl-prose", className)} dangerouslySetInnerHTML={{ __html: html }} />;
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cx("animate-pulse rounded-[var(--dl-radius)] bg-sunken", className)} />;
}

const STATUS: Record<string, [string, string]> = { live: ["Live", "bg-emerald-500"], building: ["Building", "bg-sun"], concept: ["Concept", "bg-rose"], archived: ["Archived", "bg-zinc-400"], beta: ["Beta", "bg-sun"] };
export function StatusPill({ status, className }: { status: string; className?: string }) {
  const [label, dot] = STATUS[status] || [status, "bg-zinc-400"];
  return <span className={cx("dl-chip", className)}><span className={cx("h-2 w-2 rounded-full border border-ink/40", dot, status === "live" && "animate-pulse")} />{label}</span>;
}

/** Sets <title>, description and social image for a page. */
export function useSeo(title?: string, description?: string, image?: string) {
  const { theme } = useTheme();
  useEffect(() => {
    const suffix = theme.seo?.titleSuffix || theme.siteName;
    document.title = title ? `${title} · ${suffix}` : `${theme.siteName} — ${theme.tagline}`;
    const set = (sel: string, attr: string, key: string, val?: string) => {
      if (!val) return;
      let m = document.head.querySelector<HTMLMetaElement>(sel);
      if (!m) { m = document.createElement("meta"); m.setAttribute(attr, key); document.head.appendChild(m); }
      m.content = val;
    };
    const desc = description || theme.seo?.metaDescription;
    set("meta[name='description']", "name", "description", desc);
    set("meta[property='og:title']", "property", "og:title", document.title);
    set("meta[property='og:description']", "property", "og:description", desc);
    set("meta[property='og:image']", "property", "og:image", image || theme.seo?.ogImage ? new URL(assetUrl(image || theme.seo.ogImage), window.location.origin).href : undefined);
  }, [title, description, image, theme]);
}

export function SocialIcons({ className }: { className?: string; dark?: boolean }) {
  const { theme } = useTheme();
  const map: [keyof typeof theme.socialLinks, string, string][] = [["github", "github", "GitHub"], ["linkedin", "linkedin", "LinkedIn"], ["x", "twitter", "X"], ["instagram", "instagram", "Instagram"], ["youtube", "youtube", "YouTube"], ["facebook", "facebook", "Facebook"], ["dribbble", "dribbble", "Dribbble"]];
  const items = map.filter(([k]) => theme.socialLinks?.[k]);
  if (!items.length) return null;
  return (
    <div className={cx("flex flex-wrap gap-2", className)}>
      {items.map(([k, icon, label]) => (
        <a key={k} href={theme.socialLinks[k]} target="_blank" rel="noreferrer" aria-label={label}
          className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-ink bg-surface text-ink shadow-hard-sm transition hover:-translate-x-px hover:-translate-y-px hover:bg-sun hover:text-[#111010]">
          <Icon name={icon} size={16} />
        </a>
      ))}
    </div>
  );
}

/** Round avatar mark + name, drawn in the site's own type (or an uploaded logo image). */
export function Logo({ className, size = "md" }: { className?: string; size?: "sm" | "md" | "lg" }) {
  const { theme } = useTheme();
  const img = document.documentElement.classList.contains("dark") ? theme.logoLight || theme.logo : theme.logo;
  if (img) return <img src={assetUrl(img)} alt={theme.siteName} className={cx(size === "lg" ? "h-12" : "h-9", "w-auto", className)} />;
  const [first, ...rest] = (theme.profile?.name || theme.siteName).split(" ");
  return (
    <span className={cx("inline-flex items-center gap-2.5", className)}>
      <img src={assetUrl(theme.mark)} alt="" className={cx("rounded-full border-2 border-ink bg-primary transition-transform duration-500 group-hover:rotate-[-8deg]", size === "lg" ? "h-14 w-14" : size === "sm" ? "h-8 w-8" : "h-10 w-10")} />
      <span className={cx("font-heading font-extrabold leading-none tracking-[-0.04em] text-ink", size === "lg" ? "text-2xl" : "text-[1.15rem]")}>
        {first}<span className="text-primary dark:text-sun">.</span>{rest.join(" ")}
      </span>
    </span>
  );
}

/** Small "available for work" badge with a live dot. */
export function Availability({ className }: { className?: string }) {
  const { theme } = useTheme();
  const p = theme.profile;
  if (!p) return null;
  return (
    <span className={cx("inline-flex items-center gap-2 rounded-full border-2 border-ink bg-surface px-3 py-1.5 font-mono text-[11px] font-medium text-ink shadow-hard-sm", className)}>
      <span className="relative flex h-2.5 w-2.5">
        {p.available && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60" />}
        <span className={cx("relative inline-flex h-2.5 w-2.5 rounded-full border border-ink/50", p.available ? "bg-emerald-500" : "bg-zinc-400")} />
      </span>
      {p.available ? p.availabilityText || "Available for work" : "Not taking new work right now"}
    </span>
  );
}
