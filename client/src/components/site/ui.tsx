import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { assetUrl } from "../../lib/api";
import { cx, lines } from "../../lib/utils";
import { useTheme } from "../../theme/ThemeContext";
import { Icon } from "../ui/Icon";

/** CMS image with lazy loading and a quiet fallback when missing or broken. */
export function Img({ src, alt = "", className, style, eager }: { src?: string; alt?: string; className?: string; style?: CSSProperties; eager?: boolean }) {
  const [broken, setBroken] = useState(false);
  const url = assetUrl(src);
  useEffect(() => setBroken(false), [url]);
  if (!url || broken) {
    return (
      <span role={alt ? "img" : undefined} aria-label={alt || undefined} style={style} className={cx("dl-dots flex items-center justify-center bg-sunken", className)}>
        <img src="/brand/mark.png" alt="" className="h-10 w-10 rounded-full opacity-50 grayscale" />
      </span>
    );
  }
  return <img src={url} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" onError={() => setBroken(true)} className={className} style={style} />;
}

const isExternal = (h: string) => /^(https?:)?\/\//i.test(h) || /^(mailto|tel|sms|whatsapp):/i.test(h);

/** Internal links use the router, external ones open in a new tab. */
export function SmartLink({ href, className, children, onClick, ariaLabel, style }: { href?: string; className?: string; children: ReactNode; onClick?: () => void; ariaLabel?: string; style?: CSSProperties }) {
  const h = (href || "").trim();
  if (!h) return <span className={className} style={style}>{children}</span>;
  if (h.startsWith("/") && !h.startsWith("//")) return <Link to={h} className={className} onClick={onClick} aria-label={ariaLabel} style={style}>{children}</Link>;
  if (isExternal(h)) return <a href={h} className={className} onClick={onClick} aria-label={ariaLabel} style={style} {...(/^https?:|^\/\//.test(h) ? { target: "_blank", rel: "noreferrer" } : {})}>{children}</a>;
  return <a href={h} className={className} onClick={onClick} aria-label={ariaLabel} style={style}>{children}</a>;
}

/** Diagonal arrow, used inside the round chip of primary buttons and on link rows. */
export const Arrow = ({ className, size = 14 }: { className?: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 14 14" fill="none" aria-hidden className={cx("shrink-0", className)}>
    <path d="M3.5 10.5 10.5 3.5M4.5 3.5h6v6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
/** The round arrow chip on the right of a primary button. */
export const Chip = () => <span className="dl-btn-chip"><Arrow /></span>;

/** Two buttons (primary + secondary); empty labels are skipped. */
export function Buttons({ primary, secondary, className, brand }: { primary?: [string?, string?]; secondary?: [string?, string?]; tone?: string; className?: string; brand?: boolean }) {
  const items = [primary, secondary].filter((b): b is [string, string] => !!b && !!b[0]?.trim());
  if (!items.length) return null;
  return (
    <div className={cx("flex flex-wrap items-center gap-3", className)}>
      {items.map(([label, href], i) => (
        <SmartLink key={i} href={href || "#"} className={cx("group", i === 0 ? (brand ? "dl-btn-brand" : "dl-btn-primary") : "dl-btn-secondary")}>
          {label}{i === 0 && <Chip />}
        </SmartLink>
      ))}
    </div>
  );
}

/** Two-part headline: "I build software that works" + a quieter "beyond the interface." */
export function Title({ title, accent, as = "h2", className }: { title?: string; accent?: string; as?: "h1" | "h2" | "h3"; className?: string; dark?: boolean }) {
  if (!title && !accent) return null;
  const H = as;
  return (
    <H className={cx(as === "h1" ? "dl-h1" : as === "h2" ? "dl-h2" : "text-2xl", className)}>
      {title && lines(title)}{title && accent ? " " : ""}{accent && <span className="dl-accent">{lines(accent)}</span>}
    </H>
  );
}

export function SectionHead({ eyebrow, title, accent, intro, align = "left", action, className, as }: { as?: "h1" | "h2"; eyebrow?: string; title?: string; accent?: string; intro?: ReactNode; align?: "left" | "center"; dark?: boolean; action?: ReactNode; className?: string }) {
  if (!eyebrow && !title && !accent && !intro && !action) return null;
  return (
    <div className={cx("dl-reveal mb-12 flex flex-col gap-6 lg:mb-16", align === "center" ? "items-center text-center" : "lg:flex-row lg:items-end lg:justify-between", className)}>
      <div className={cx("max-w-3xl", align === "center" && "flex flex-col items-center")}>
        {eyebrow && <p className="dl-eyebrow mb-6">{eyebrow}</p>}
        <Title as={as} title={title} accent={accent} />
        {intro && (typeof intro === "string" ? <p className={cx("dl-lead mt-6", align === "center" && "mx-auto")}>{intro}</p> : intro)}
      </div>
      {action}
    </div>
  );
}

export type SectionData = Record<string, any>;
/** Section backgrounds from the page builder's Appearance tab. Old values (white/subtle/dark) still work. */
const TONE: Record<string, string> = { white: "", paper: "", subtle: "tone-subtle", dark: "tone-ink", ink: "tone-ink", green: "tone-green", sun: "tone-sun" };
const SPACING: Record<string, string> = { normal: "py-24 lg:py-36", compact: "py-14 lg:py-20", roomy: "py-32 lg:py-48", "flush-top": "pb-24 pt-2 lg:pb-36" };

/** Wraps every section: background tone, spacing and anchor come from the Appearance tab. */
export function Section({ data, fallbackBg = "paper", className, children }: { data: SectionData; fallbackBg?: string; className?: string; children: ReactNode; grain?: boolean }) {
  const bg = !data._bg || data._bg === "auto" ? fallbackBg : data._bg;
  const tone = TONE[bg] ?? "";
  return (
    <section id={data._anchor || undefined} data-tone={bg} className={cx("relative", tone, SPACING[data._spacing] || SPACING.normal, className)}>
      {children}
    </section>
  );
}
export const isDark = (data: SectionData, fallback = "paper") => ["dark", "ink", "green"].includes(!data._bg || data._bg === "auto" ? fallback : data._bg);

export function Rich({ html, className }: { html?: string; className?: string }) {
  if (!html) return null;
  return <div className={cx("dl-prose", className)} dangerouslySetInnerHTML={{ __html: html }} />;
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cx("animate-pulse rounded-card bg-sunken", className)} />;
}

const STATUS: Record<string, [string, string]> = { live: ["Live", "bg-emerald-500"], building: ["Building", "bg-sun"], concept: ["Concept", "bg-rose"], archived: ["Archived", "bg-zinc-400"], beta: ["Beta", "bg-sun"] };
export function StatusPill({ status, className }: { status: string; className?: string }) {
  const [label, dot] = STATUS[status] || [status, "bg-zinc-400"];
  return <span className={cx("dl-sticker", className)}><span className={cx("h-1.5 w-1.5 rounded-full", dot, status === "live" && "animate-pulse")} />{label}</span>;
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
          className="flex h-10 w-10 items-center justify-center rounded-full bg-surface text-ink shadow-inset transition hover:bg-ink hover:text-paper">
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
  if (img) return <img src={assetUrl(img)} alt={theme.siteName} className={cx(size === "lg" ? "h-12" : "h-8", "w-auto", className)} />;
  const name = theme.profile?.name || theme.siteName;
  return (
    <span className={cx("inline-flex items-center gap-2", className)}>
      <img src={assetUrl(theme.mark)} alt="" className={cx("rounded-full bg-primary object-cover transition-transform duration-700 ease-out group-hover:rotate-[-12deg]", size === "lg" ? "h-12 w-12" : size === "sm" ? "h-7 w-7" : "h-8 w-8")} />
      <span className={cx("font-heading font-semibold leading-none tracking-[-0.03em] text-ink", size === "lg" ? "text-2xl" : "text-[15px]")}>{name}</span>
    </span>
  );
}

/** "Available for work" pill with a live dot. */
export function Availability({ className }: { className?: string }) {
  const { theme } = useTheme();
  const p = theme.profile;
  if (!p) return null;
  return (
    <span className={cx("inline-flex items-center gap-2 rounded-full bg-surface/80 px-3 py-1.5 text-[13px] font-medium text-ink shadow-inset backdrop-blur", className)}>
      <span className="relative flex h-2 w-2">
        {p.available && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60" />}
        <span className={cx("relative inline-flex h-2 w-2 rounded-full", p.available ? "bg-emerald-500" : "bg-zinc-400")} />
      </span>
      {p.available ? p.availabilityText || "Available for work" : "Not taking new work right now"}
    </span>
  );
}

/* ---------------------------------------------------------------- motion helpers --- */

export const prefersReducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** 0 → 1 as the element travels through the viewport (or its own height, for sticky scenes). */
export function useScrollProgress<T extends HTMLElement>(mode: "through" | "pin" | "enter" = "through") {
  const ref = useRef<T>(null);
  const [p, setP] = useState(0);
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      raf = 0;
      const el = ref.current; if (!el) return;
      const r = el.getBoundingClientRect(), vh = window.innerHeight;
      const v = mode === "pin" ? -r.top / Math.max(1, r.height - vh) : mode === "enter" ? (vh - r.top) / Math.max(1, r.height) : (vh - r.top) / (vh + r.height);
      setP(Math.min(1, Math.max(0, v)));
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(tick); };
    tick();
    window.addEventListener("scroll", on, { passive: true }); window.addEventListener("resize", on);
    return () => { window.removeEventListener("scroll", on); window.removeEventListener("resize", on); cancelAnimationFrame(raf); };
  }, [mode]);
  return [ref, p] as const;
}

/** Pointer position over an element, -1 … 1 on each axis, eased. */
export function usePointer<T extends HTMLElement>(strength = 1) {
  const ref = useRef<T>(null);
  const [pt, setPt] = useState({ x: 0, y: 0 });
  useEffect(() => {
    const el = ref.current; if (!el || prefersReducedMotion() || matchMedia("(pointer: coarse)").matches) return;
    let tx = 0, ty = 0, x = 0, y = 0, raf = 0;
    const loop = () => { x += (tx - x) * 0.08; y += (ty - y) * 0.08; setPt({ x: x * strength, y: y * strength }); raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.001 ? requestAnimationFrame(loop) : 0; };
    const move = (e: PointerEvent) => { const r = el.getBoundingClientRect(); tx = ((e.clientX - r.left) / r.width) * 2 - 1; ty = ((e.clientY - r.top) / r.height) * 2 - 1; if (!raf) raf = requestAnimationFrame(loop); };
    const leave = () => { tx = 0; ty = 0; if (!raf) raf = requestAnimationFrame(loop); };
    el.addEventListener("pointermove", move); el.addEventListener("pointerleave", leave);
    return () => { el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", leave); cancelAnimationFrame(raf); };
  }, [strength]);
  return [ref, pt] as const;
}
