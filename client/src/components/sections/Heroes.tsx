import { useEffect, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { assetUrl } from "../../lib/api";
import { cx, lines } from "../../lib/utils";
import { useTheme } from "../../theme/ThemeContext";
import { useList } from "../../content/collections";
import { Icon } from "../ui/Icon";
import { Availability, Buttons, Img, Section, Title, prefersReducedMotion, usePointer, useScrollProgress, type SectionData } from "../site/ui";

const DEPTH = 2600; // how far the room goes back, in px

type Wall = "left" | "right" | "floor" | "ceiling";
/** Each wall is a plane hinged on one edge of the viewport and swung back into the screen. */
const WALL: Record<Wall, CSSProperties> = {
  left: { left: 0, top: 0, width: DEPTH, height: "100%", transformOrigin: "left center", transform: "rotateY(90deg)" },
  right: { right: 0, top: 0, width: DEPTH, height: "100%", transformOrigin: "right center", transform: "rotateY(-90deg)" },
  floor: { left: 0, bottom: 0, width: "100%", height: DEPTH, transformOrigin: "center bottom", transform: "rotateX(90deg)" },
  ceiling: { left: 0, top: 0, width: "100%", height: DEPTH, transformOrigin: "center top", transform: "rotateX(-90deg)" },
};
/** Where a tile sits on a wall: `d` is its distance from the front edge (px), `at` its position across the wall (%), `size` its span across (%). */
interface Spot { wall: Wall; d: number; at: number; size: number; len: number }
const COVER_SPOTS: Spot[] = [
  { wall: "left", d: 180, at: 16, size: 36, len: 620 },
  { wall: "right", d: 620, at: 46, size: 34, len: 600 },
  { wall: "left", d: 1250, at: 54, size: 30, len: 560 },
  { wall: "ceiling", d: 900, at: 34, size: 26, len: 420 },
  { wall: "right", d: 1650, at: 10, size: 32, len: 560 },
  { wall: "floor", d: 1150, at: 58, size: 24, len: 380 },
  { wall: "left", d: 2150, at: 20, size: 30, len: 520 },
  { wall: "floor", d: 300, at: 14, size: 20, len: 300 },
];
const STICKER_SPOTS: Spot[] = [
  { wall: "floor", d: 650, at: 30, size: 0, len: 0 },
  { wall: "ceiling", d: 300, at: 62, size: 0, len: 0 },
  { wall: "right", d: 150, at: 18, size: 0, len: 0 },
  { wall: "floor", d: 1900, at: 44, size: 0, len: 0 },
  { wall: "ceiling", d: 1700, at: 18, size: 0, len: 0 },
];

function tileStyle(s: Spot): CSSProperties {
  // Tiles are laid out in the wall's own coordinates: one axis runs into the room, the other across it.
  const deep = s.wall === "left" || s.wall === "ceiling";
  if (s.wall === "left" || s.wall === "right") {
    return { position: "absolute", top: `${s.at}%`, height: s.size ? `${s.size}%` : undefined, width: s.len || undefined, [deep ? "left" : "right"]: s.d };
  }
  return { position: "absolute", left: `${s.at}%`, width: s.size ? `${s.size}%` : undefined, height: s.len || undefined, [deep ? "top" : "bottom"]: s.d };
}

function Room({ covers, stickers, progress, pt }: { covers: { src: string; alt: string; href: string }[]; stickers: { label: string; icon: string }[]; progress: number; pt: { x: number; y: number } }) {
  const byWall = (w: Wall) => (
    <div key={w} className="dl-wall absolute" style={{ ...WALL[w], backfaceVisibility: "hidden" }}>
      {covers.map((c, i) => COVER_SPOTS[i]?.wall === w && (
        <Link key={c.href + i} to={c.href} tabIndex={-1} aria-hidden className="block overflow-hidden bg-sunken shadow-card" style={tileStyle(COVER_SPOTS[i])}>
          <Img src={c.src} alt="" eager className="h-full w-full object-cover" />
        </Link>
      ))}
      {stickers.map((s, i) => STICKER_SPOTS[i]?.wall === w && (
        <span key={s.label} className="dl-sticker absolute whitespace-nowrap !px-5 !py-2.5 !text-[26px]" style={tileStyle(STICKER_SPOTS[i])}>
          {s.icon && <Icon name={s.icon} size={26} />}{s.label}
        </span>
      ))}
    </div>
  );
  return (
    <div aria-hidden className="absolute inset-0" style={{ perspective: "1000px", perspectiveOrigin: `${50 + pt.x * 6}% ${50 + pt.y * 6}%` }}>
      <div className="absolute inset-0" style={{ transformStyle: "preserve-3d", transform: `translateZ(${progress * DEPTH * 0.62}px) rotateX(${pt.y * -1.6}deg) rotateY(${pt.x * 2.4}deg)` }}>
        {(["ceiling", "floor", "left", "right"] as Wall[]).map(byWall)}
        <div className="dl-wall absolute inset-0" style={{ transform: `translateZ(-${DEPTH}px)` }} />
      </div>
    </div>
  );
}

function Stats({ stats, className, style }: { stats: { value: string; label: string }[]; className?: string; style?: CSSProperties }) {
  if (!stats.length) return null;
  return (
    <dl className={cx("grid grid-cols-2 gap-x-8 gap-y-5 sm:grid-cols-4", className)} style={style}>
      {stats.map((s, i) => (
        <div key={i} className="border-t border-ink/15 pt-3">
          <dd className="font-heading text-[1.7rem] font-medium leading-none tracking-[-0.04em] text-ink">{s.value}</dd>
          <dt className="mt-1.5 text-[13px] leading-tight text-muted">{s.label}</dt>
        </div>
      ))}
    </dl>
  );
}

function TunnelHero({ data }: { data: SectionData }) {
  const projects = useList("projects");
  const reduced = prefersReducedMotion();
  const [ref, p] = useScrollProgress<HTMLElement>("pin");
  const [stage, pt] = usePointer<HTMLDivElement>(1);
  const [entered, setEntered] = useState(false);
  useEffect(() => { const t = window.setTimeout(() => setEntered(true), 60); return () => window.clearTimeout(t); }, []);
  const progress = reduced ? 0 : p;
  const covers = (projects || []).filter((x) => x.coverImage).slice(0, COVER_SPOTS.length).map((x) => ({ src: x.coverImage, alt: x.title, href: `/work/${x.slug}` }));
  const stickers: { label: string; icon: string }[] = data.stickers || [];
  const stats: { value: string; label: string }[] = data.stats || [];
  const fade = Math.max(0, 1 - progress * 2.6);

  return (
    <section ref={ref} id={data._anchor || undefined} className={cx("relative", reduced ? "h-[100svh]" : "h-[185svh]")}>
      <div ref={stage} className="sticky top-0 h-[100svh] min-h-[620px] overflow-hidden bg-paper">
        {/* The room assembles on load: walls swing open from flat. */}
        <div className="absolute inset-0 transition-[opacity,transform] duration-[1600ms] ease-out" style={{ opacity: entered ? 1 : 0, transform: entered ? "none" : "scale(1.12)" }}>
          <Room covers={covers} stickers={stickers} progress={progress} pt={pt} />
        </div>
        <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(ellipse 46% 42% at 50% 50%, rgb(var(--paper)) 0%, rgb(var(--paper) / .92) 40%, rgb(var(--paper) / 0) 100%)", opacity: fade }} />

        <div className="relative z-10 flex h-full flex-col items-center justify-center px-5 pt-16 text-center"
          style={{ opacity: fade, transform: `translateY(${progress * -60}px) scale(${1 + progress * 0.25})`, pointerEvents: fade < 0.2 ? "none" : undefined }}>
          <div className="flex flex-wrap items-center justify-center gap-2 animate-rise">
            {data.showAvailability !== false && <Availability />}
          </div>
          <Title as="h1" title={data.title} accent={data.titleAccent} className="dl-hero-title mt-7 max-w-[15ch] animate-rise [animation-delay:120ms] lg:!text-[6.4rem]" />
          {data.text && <p className="dl-lead mx-auto mt-6 max-w-[34rem] animate-rise text-ink/70 [animation-delay:220ms]">{lines(data.text)}</p>}
          <Buttons primary={[data.primaryLabel, data.primaryHref]} secondary={[data.secondaryLabel, data.secondaryHref]} className="mt-9 justify-center animate-rise [animation-delay:320ms]" />
        </div>

        <div className="dl-container absolute inset-x-0 bottom-6 z-10 flex items-end justify-between gap-8" style={{ opacity: fade }}>
          <Stats stats={stats} className="dl-hero-stats hidden max-w-2xl flex-1 animate-rise [animation-delay:500ms] md:grid" />
          {!reduced && <span className="hidden shrink-0 items-center gap-2 text-[13px] text-muted animate-fade [animation-delay:1.2s] sm:flex"><span className="relative block h-8 w-[1.5px] overflow-hidden rounded-full bg-ink/10"><span className="absolute inset-x-0 top-0 h-3 animate-[rise_1.6s_ease-in-out_infinite] bg-ink/60" /></span>Scroll to step inside</span>}
        </div>
      </div>
      {stats.length > 0 && <div className="dl-container -mt-[1px] pb-10 md:hidden"><Stats stats={stats} /></div>}
    </section>
  );
}

/** Your illustration, with glass cards orbiting it in 3D. */
function PortraitHero({ data }: { data: SectionData }) {
  const { theme } = useTheme();
  const stickers: { label: string; icon: string }[] = data.stickers || [];
  const stats: { value: string; label: string }[] = data.stats || [];
  const portrait = data.image || theme.portrait;
  const cards = [...stickers.map((s) => ({ title: s.label, icon: s.icon || "sparkles", text: "" })), ...stats.map((s) => ({ title: s.value, icon: "", text: s.label }))].slice(0, 8);
  const [stage, pt] = usePointer<HTMLDivElement>(1);
  return (
    <Section data={data} className="!pb-0 !pt-36 lg:!pt-40">
      <div ref={stage} className="dl-container flex flex-col items-center text-center">
        {data.showAvailability !== false && <Availability className="animate-rise" />}
        <Title as="h1" title={data.title} accent={data.titleAccent} className="mt-7 max-w-[16ch] animate-rise [animation-delay:100ms]" />
        {data.text && <p className="dl-lead mx-auto mt-6 animate-rise [animation-delay:200ms]">{lines(data.text)}</p>}
        <Buttons primary={[data.primaryLabel, data.primaryHref]} secondary={[data.secondaryLabel, data.secondaryHref]} className="mt-9 justify-center animate-rise [animation-delay:300ms]" />
        <div className="relative mt-10 h-[440px] w-full max-w-4xl sm:h-[560px]" style={{ perspective: "1400px" }}>
          <div className="absolute inset-0" style={{ transformStyle: "preserve-3d", transform: `rotateX(${pt.y * -3}deg) rotateY(${pt.x * 5}deg)` }}>
            <div className="absolute left-1/2 top-[46%] animate-orbit" style={{ transformStyle: "preserve-3d" }}>
              {cards.map((c, i) => (
                <div key={i} className="dl-glass absolute -ml-[86px] -mt-10 w-[172px] rounded-[18px] p-3.5 text-left"
                  style={{ transform: `rotateY(${(i * 360) / cards.length}deg) translateZ(clamp(210px, 34vw, 360px))`, backfaceVisibility: "hidden" }}>
                  {c.icon && <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-ink text-paper"><Icon name={c.icon} size={15} /></span>}
                  <p className={cx("font-heading font-medium leading-tight tracking-[-0.02em]", c.icon ? "mt-2.5 text-[15px]" : "text-[1.6rem]")}>{c.title}</p>
                  {c.text && <p className="mt-1 text-[12px] leading-snug text-muted">{c.text}</p>}
                </div>
              ))}
            </div>
            <img src={assetUrl(portrait)} alt={theme.profile?.name || theme.siteName} className="absolute bottom-0 left-1/2 w-[min(78%,460px)] -translate-x-[46%] animate-pop [animation-delay:250ms]" style={{ transform: "translateZ(0)" }} />
          </div>
        </div>
      </div>
    </Section>
  );
}

export function Hero({ data }: { data: SectionData }) {
  return data.style === "portrait" ? <PortraitHero data={data} /> : <TunnelHero data={data} />;
}

export function PageHero({ data }: { data: SectionData }) {
  const center = data.align === "center";
  return (
    <Section data={data} className="!pb-14 !pt-36 lg:!pb-20 lg:!pt-48">
      <div className={cx("dl-container grid items-end gap-12", data.image && !center && "lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]")}>
        <div className={cx(center && "mx-auto flex max-w-4xl flex-col items-center text-center")}>
          {data.eyebrow && <p className="dl-eyebrow animate-rise">{data.eyebrow}</p>}
          <Title as="h1" title={data.title} accent={data.titleAccent} className="mt-7 max-w-[18ch] animate-rise [animation-delay:80ms]" />
          {data.text && <p className={cx("dl-lead mt-7 animate-rise [animation-delay:160ms]", center && "mx-auto")}>{lines(data.text)}</p>}
          <Buttons primary={[data.primaryLabel, data.primaryHref]} secondary={[data.secondaryLabel, data.secondaryHref]} className={cx("mt-9 animate-rise [animation-delay:240ms]", center && "justify-center")} />
        </div>
        {data.image && !center && (
          <div className="relative mx-auto w-full max-w-md animate-pop overflow-hidden rounded-card bg-primary [animation-delay:200ms]">
            <Img src={data.image} alt="" className="relative mx-auto mt-8 w-[92%]" eager />
          </div>
        )}
      </div>
    </Section>
  );
}

