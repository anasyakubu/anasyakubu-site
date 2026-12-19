import { useState } from "react";
import { assetUrl } from "../../lib/api";
import { useTheme } from "../../theme/ThemeContext";
import { SEO, canonicalUrl } from "../../seo/config";
import { clip, fullTitle } from "../../seo/meta";
import { cx } from "../../lib/utils";

/**
 * Shows how a page will look in Google results and as a shared link, using the same rules the
 * site uses to build its tags (title + suffix, 160-character descriptions, fallbacks), so what
 * you see here is what crawlers get after the next build.
 */
export function SeoPreview({ path, title, description, image, fallbackDescription, isHome }: {
  path: string; title: string; description?: string; image?: string; fallbackDescription?: string; isHome?: boolean;
}) {
  const { theme } = useTheme();
  const [tab, setTab] = useState<"search" | "social">("search");
  const full = fullTitle(theme, isHome ? "" : title);
  const desc = clip(description || fallbackDescription || theme.seo?.metaDescription || "");
  const url = canonicalUrl(path);
  const img = image || theme.seo?.ogImage || SEO.defaultImage.path;
  const crumbs = url.replace(/^https?:\/\//, "").replace(/\/$/, "").split("/");

  return (
    <div>
      <div role="tablist" aria-label="Preview" className="mb-3 inline-flex rounded-full bg-sunken/80 p-0.5 text-[12.5px]">
        {(["search", "social"] as const).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={cx("rounded-full px-3 py-1 transition", tab === t ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink")}>
            {t === "search" ? "Google" : "Shared link"}
          </button>
        ))}
      </div>
      {tab === "search" ? (
        <div className="rounded-2xl bg-white p-4 text-left font-[arial,sans-serif] shadow-inset dark:bg-[#1f1f1f]">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center overflow-hidden rounded-full bg-[#f1f3f4]"><img src="/favicon.ico" alt="" className="h-[18px] w-[18px]" /></span>
            <span className="min-w-0 leading-tight"><span className="block truncate text-[13px] text-[#202124] dark:text-[#dadce0]">{theme.siteName}</span><span className="block truncate text-[12px] text-[#4d5156] dark:text-[#bdc1c6]">{crumbs.join(" › ")}</span></span>
          </div>
          <p className="mt-2 line-clamp-1 text-[18px] leading-snug text-[#1a0dab] dark:text-[#99c3ff]">{full}</p>
          <p className="mt-1 line-clamp-2 text-[13px] leading-[1.55] text-[#4d5156] dark:text-[#bdc1c6]">{desc || <em className="text-[#9aa0a6]">No description yet — Google will pick text from the page.</em>}</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl bg-surface shadow-inset">
          <div className="aspect-[1200/630] bg-sunken"><img src={assetUrl(img)} alt="" className="h-full w-full object-cover" /></div>
          <div className="space-y-0.5 px-3.5 py-3">
            <p className="text-[11.5px] uppercase text-muted">{crumbs[0]}</p>
            <p className="line-clamp-1 text-[14px] font-semibold text-ink">{full}</p>
            <p className="line-clamp-2 text-[12.5px] text-muted">{desc}</p>
          </div>
        </div>
      )}
      <div className="mt-3 grid grid-cols-2 gap-2 text-[12px]">
        <Meter label="Title" n={full.length} good={[30, 60]} max={70} />
        <Meter label="Description" n={desc.length} good={[110, 160]} max={160} />
      </div>
    </div>
  );
}

function Meter({ label, n, good, max }: { label: string; n: number; good: [number, number]; max: number }) {
  const ok = n >= good[0] && n <= good[1];
  const note = n === 0 ? "missing" : n < good[0] ? "a bit short" : n > good[1] ? "may be cut off" : "good length";
  return (
    <div className="rounded-xl bg-sunken/60 px-3 py-2">
      <div className="flex justify-between text-muted"><span>{label}</span><span className="tabular-nums">{n}</span></div>
      <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-ink/10"><div className={cx("h-full rounded-full", ok ? "bg-accent" : "bg-sun")} style={{ width: `${Math.min(100, (n / max) * 100)}%` }} /></div>
      <p className={cx("mt-1", ok ? "text-accent" : "text-muted")}>{note}</p>
    </div>
  );
}

