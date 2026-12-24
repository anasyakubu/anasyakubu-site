/**
 * Mobile app projects: phone frames, the phone group used when an app has no cover image,
 * the swipeable strip of app screens on the case study, and the store buttons.
 *
 * Screens can be plain screenshots (drawn inside a phone frame here) or finished mockups
 * that already include a device (shown as they are) — the "screensFramed" switch in the admin.
 */
import { useRef, type CSSProperties } from "react";
import { FaApple, FaGooglePlay } from "react-icons/fa6";
import type { Project } from "../../lib/types";
import { appScreens, isApp, platformLabel, type Screen } from "../../lib/projects";
import { cx } from "../../lib/utils";
import { Icon } from "../ui/Icon";
import { Img } from "./ui";

const validColor = (color?: string) => /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test((color || "").trim()) ? color!.trim() : "";

/** Backdrop behind phones: the project's brand colour, or the site's sunken grey. */
function backdrop(color?: string): CSSProperties {
  const c = validColor(color);
  return c ? { backgroundColor: c } : {};
}

/** True when text on this backdrop should be light (dark brand colours). */
function isDark(color?: string) {
  let c = validColor(color).slice(1);
  if (!c) return false;
  if (c.length === 3) c = c.split("").map((x) => x + x).join("");
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.35;
}

/** One phone. Plain screenshots get a frame; mockups (framed) are shown as they are. Sized by height. */
export function Phone({ src, alt = "", framed, className, style, eager }: { src: string; alt?: string; framed?: boolean; className?: string; style?: CSSProperties; eager?: boolean }) {
  if (framed) return <Img src={src} alt={alt} eager={eager} style={style} className={cx("block h-full w-auto max-w-none object-contain drop-shadow-[0_24px_40px_rgba(0,0,0,.28)]", className)} />;
  return (
    <span style={style} className={cx("relative block aspect-[9/19.5] h-full shrink-0 rounded-[15%/7%] bg-[#0b0b0b] p-[3.4%] shadow-[0_30px_60px_-20px_rgba(0,0,0,.45),inset_0_0_0_1.5px_rgba(255,255,255,.14)]", className)}>
      <span className="relative block h-full w-full overflow-hidden rounded-[12%/5.6%] bg-sunken">
        <Img src={src} alt={alt} eager={eager} className="absolute inset-0 block h-full w-full object-cover object-top" />
        <span aria-hidden className="absolute left-1/2 top-[1.6%] h-[3.4%] w-[30%] -translate-x-1/2 rounded-full bg-black" />
      </span>
    </span>
  );
}

/** Up to three phones, the first in front, on the project's colour. Fills its positioned parent. */
export function PhoneStage({ screens, framed, color, eager, lifted }: { screens: Screen[]; framed?: boolean; color?: string; eager?: boolean; lifted?: boolean }) {
  const shown = screens.slice(0, 3);
  const order = shown.length === 3 ? [1, 0, 2] : shown.map((_, i) => i); // middle phone is the first screen
  return (
    <span className={cx("absolute inset-0 flex justify-center overflow-hidden bg-sunken", lifted ? "items-start pt-[5%]" : "items-center")} style={backdrop(color)}>
      <span aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(255,255,255,.35),transparent_60%)]" />
      <span className={cx("relative flex items-center justify-center", lifted ? "h-[58%]" : "h-[80%]")}>
        {order.map((idx, pos) => {
          const s = shown[idx];
          const front = idx === 0;
          const side = shown.length === 3 ? (pos === 0 ? -1 : pos === 2 ? 1 : 0) : shown.length === 2 ? (pos === 0 ? -1 : 1) : 0;
          return (
            <Phone key={idx} src={s.image} alt={s.caption} framed={framed} eager={eager && front}
              className={cx("transition-transform duration-700 ease-out", !front && "opacity-95", front ? "z-10" : "z-0")}
              style={{
                height: front || shown.length === 2 ? "100%" : "84%",
                marginInline: shown.length === 1 ? 0 : side === 0 ? "-1.5%" : "-3%",
                transform: side ? `rotate(${side * 5}deg) translateY(${shown.length === 3 ? 4 : 2}%)` : undefined,
              }} />
          );
        })}
      </span>
    </span>
  );
}

/**
 * The picture for a project anywhere on the site: the cover image when there is one,
 * otherwise (for apps) its screens in phones. `className` sizes and positions it either way.
 */
export function ProjectCover({ p, className, eager, alt = "", lifted }: { p: Project; className?: string; eager?: boolean; alt?: string; /** keep phones in the top part, clear of an overlay at the bottom */ lifted?: boolean }) {
  const screens = appScreens(p);
  if (p.coverImage || !isApp(p) || !screens.length) return <Img src={p.coverImage} alt={alt} eager={eager} className={className} />;
  const positioned = /(^|\s)(absolute|fixed)(\s|$)/.test(className || "");
  return (
    <span role={alt ? "img" : undefined} aria-label={alt || undefined} className={cx(positioned ? "" : "relative", "block overflow-hidden", className)}>
      <PhoneStage screens={screens} framed={p.screensFramed} color={p.brandColor} eager={eager} lifted={lifted} />
    </span>
  );
}

/** App screens on a case study: a row of phones you can swipe or step through. */
export function ScreensStrip({ p }: { p: Project }) {
  const screens = appScreens(p);
  const row = useRef<HTMLDivElement>(null);
  if (!screens.length) return null;
  const step = (d: number) => row.current?.scrollBy({ left: d * Math.max(260, row.current.clientWidth * 0.6), behavior: "smooth" });
  return (
    <section className="pt-16 lg:pt-24" aria-label="App screens">
      <div className="dl-container">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <span className="dl-eyebrow">App screens</span>
            <p className="mt-3 text-[15px] text-muted">{screens.length} screen{screens.length === 1 ? "" : "s"}{platformLabel(p) ? ` · ${platformLabel(p)}` : ""}</p>
          </div>
          {screens.length > 2 && (
            <div className="flex gap-2">
              <button type="button" aria-label="Previous screens" onClick={() => step(-1)} className="flex h-11 w-11 items-center justify-center rounded-full bg-surface shadow-inset transition hover:bg-ink hover:text-paper"><Icon name="arrow-left" size={17} /></button>
              <button type="button" aria-label="Next screens" onClick={() => step(1)} className="flex h-11 w-11 items-center justify-center rounded-full bg-surface shadow-inset transition hover:bg-ink hover:text-paper"><Icon name="arrow-right" size={17} /></button>
            </div>
          )}
        </div>
        <div className="overflow-hidden rounded-card bg-sunken" style={backdrop(p.brandColor)}>
          <div ref={row} className="flex snap-x snap-mandatory scroll-px-6 gap-6 overflow-x-auto px-6 py-10 [scrollbar-width:none] sm:scroll-px-12 sm:gap-10 sm:px-12 sm:py-14 [&::-webkit-scrollbar]:hidden">
            {screens.map((s, i) => (
              <figure key={i} className="dl-reveal flex shrink-0 snap-center flex-col items-center sm:snap-start">
                <div className="h-[440px] sm:h-[520px]"><Phone src={s.image} alt={s.caption || `${p.title} screen ${i + 1}`} framed={p.screensFramed} /></div>
                {s.caption && <figcaption className={cx("mt-4 max-w-[220px] text-center text-[13px] font-medium", isDark(p.brandColor) ? "text-white/85" : "text-ink/75")}>{s.caption}</figcaption>}
              </figure>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/** App Store / Google Play buttons, shown when the links are set. */
export function StoreButtons({ p }: { p: Project }) {
  if (!p.appStoreUrl && !p.playStoreUrl) return null;
  const cls = "group inline-flex items-center gap-2.5 rounded-full bg-ink py-2 pl-4 pr-5 text-paper transition hover:-translate-y-0.5";
  return (
    <>
      {p.appStoreUrl && <a href={p.appStoreUrl} target="_blank" rel="noreferrer" className={cls}><FaApple size={22} aria-hidden /><span className="flex flex-col leading-none"><span className="text-[10px] opacity-70">Download on the</span><span className="mt-0.5 text-[15px] font-medium">App Store</span></span></a>}
      {p.playStoreUrl && <a href={p.playStoreUrl} target="_blank" rel="noreferrer" className={cls}><FaGooglePlay size={18} aria-hidden /><span className="flex flex-col leading-none"><span className="text-[10px] opacity-70">Get it on</span><span className="mt-0.5 text-[15px] font-medium">Google Play</span></span></a>}
    </>
  );
}
