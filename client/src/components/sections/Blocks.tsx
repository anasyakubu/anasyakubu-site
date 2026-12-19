import { useEffect, useMemo, useRef, useState } from "react";
import { assetUrl } from "../../lib/api";
import { cx, lines, pad2, telHref } from "../../lib/utils";
import { useTheme } from "../../theme/ThemeContext";
import { Icon } from "../ui/Icon";
import { BookingWizard } from "../site/Booking";
import { ContactForm } from "../site/ContactForm";
import { NewsletterForm } from "../site/Newsletter";
import { Buttons, Img, Rich, Section, SectionHead, SmartLink, SocialIcons, Title, prefersReducedMotion, useReducedMotion, useScrollProgress, type SectionData } from "../site/ui";

export { GitHub } from "./GitHub";
export { Presence } from "./Presence";
const splitLines = (s?: string) => String(s || "").split("\n").map((x) => x.trim()).filter(Boolean);
const delay = (i: number, step = 80) => ({ ["--d" as string]: `${i * step}ms` });

/** Counts up to the number at the start of a value ("200+", "1M+", "3,000+") once it scrolls into view. */
export function CountUp({ value, className }: { value: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const m = /^([^\d]*)([\d,.]+)(.*)$/.exec(String(value || ""));
  // The real number is always in the HTML; it only counts up when it scrolls into view later.
  const [shown, setShown] = useState(value);
  useEffect(() => {
    if (!m || prefersReducedMotion()) { setShown(value); return; }
    const el0 = ref.current;
    if (!el0 || el0.getBoundingClientRect().top < window.innerHeight) { setShown(value); return; }
    setShown(`${m[1]}0${m[3]}`);
    const target = parseFloat(m[2].replace(/,/g, "")), decimals = (m[2].split(".")[1] || "").length, comma = m[2].includes(",");
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const step = (t: number) => {
        const k = Math.min(1, (t - t0) / 1400), v = target * (1 - Math.pow(1 - k, 4));
        const s = decimals ? v.toFixed(decimals) : Math.round(v).toLocaleString("en-US", { useGrouping: comma });
        setShown(`${m[1]}${s}${m[3]}`);
        if (k < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    }, { threshold: 0.4 });
    if (ref.current) io.observe(ref.current);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return <span ref={ref} className={cx("tabular-nums", className)}>{shown}</span>;
}

/* --------------------------------------------------------------- content --- */
export function Split({ data }: { data: SectionData }) {
  const points = splitLines(data.points);
  const stats: { value: string; label: string }[] = data.stats || [];
  const cutout = data.imageStyle === "cutout";
  const [ref, p] = useScrollProgress<HTMLDivElement>();
  const shift = useReducedMotion() ? 0 : (p - 0.5) * 40;
  return (
    <Section data={data}>
      <div className="dl-container grid items-center gap-14 lg:grid-cols-2 lg:gap-20">
        <div ref={ref} className={cx("dl-reveal relative", data.reverse ? "lg:order-first" : "lg:order-last")}>
          {cutout ? (
            <div className="relative mx-auto aspect-[4/4.4] max-w-lg">
              <div className="absolute inset-x-0 bottom-0 top-[12%] overflow-hidden rounded-card bg-primary"><div className="dl-dots absolute inset-0 opacity-30" /></div>
              <Img src={data.image} alt="" className="absolute bottom-0 left-1/2 w-[94%] -translate-x-[46%]" style={{ transform: `translate(-46%, ${shift * -0.4}px)` }} />
              {points.slice(0, 3).map((pt, i) => (
                <span key={pt} className={cx("dl-glass absolute z-10 flex items-center gap-2.5 rounded-[16px] py-2.5 pl-2.5 pr-4 text-[14px] font-medium animate-float", ["left-[-4%] top-[22%]", "right-[-6%] top-[44%]", "left-[2%] bottom-[12%]"][i])}
                  style={{ animationDelay: `${i * 1.3}s`, transform: `translateY(${shift * (0.4 + i * 0.25)}px)` }}>
                  <span className="flex h-7 w-7 items-center justify-center rounded-[9px] bg-ink text-paper"><Icon name="check" size={14} strokeWidth={2.4} /></span>{pt}
                </span>
              ))}
              {data.imageCaption && <span className="dl-sticker absolute right-5 top-[16%] z-10">{data.imageCaption}</span>}
            </div>
          ) : (
            <div className="relative overflow-hidden rounded-card bg-sunken">
              <Img src={data.image} alt="" className="aspect-[4/3.6] w-full scale-[1.12] object-cover" style={{ transform: `translateY(${shift}px) scale(1.12)` }} />
              {data.imageCaption && <span className="dl-sticker absolute bottom-4 left-4">{data.imageCaption}</span>}
            </div>
          )}
        </div>
        <div className="dl-reveal">
          {data.eyebrow && <p className="dl-eyebrow mb-6">{data.eyebrow}</p>}
          <Title title={data.title} accent={data.titleAccent} />
          <Rich html={data.body} className="mt-7 !text-[1.05rem] !text-muted" />
          {points.length > 0 && (
            <ul className="mt-8 grid gap-x-6 gap-y-3 border-t border-ink/10 pt-7 sm:grid-cols-2">
              {points.map((pt) => <li key={pt} className="flex items-start gap-3 text-[15px] font-medium"><Icon name="check" size={17} strokeWidth={2.2} className="mt-0.5 shrink-0 text-accent" />{pt}</li>)}
            </ul>
          )}
          {stats.length > 0 && <div className="mt-9 flex flex-wrap gap-10">{stats.map((s) => <div key={s.label}><CountUp value={s.value} className="font-heading text-4xl font-medium tracking-[-0.04em]" /><p className="mt-1 text-[13px] text-muted">{s.label}</p></div>)}</div>}
          <Buttons primary={[data.primaryLabel, data.primaryHref]} secondary={[data.secondaryLabel, data.secondaryHref]} className="mt-10" />
        </div>
      </div>
    </Section>
  );
}

/** A large sentence whose words light up as you read down the page. *Starred* words end darker than the rest. */
export function Statement({ data }: { data: SectionData }) {
  const words = useMemo(() => {
    const out: { w: string; hi: boolean }[] = [];
    String(data.text || "").split(/(\*[^*]+\*)/g).forEach((part) => {
      const hi = part.startsWith("*") && part.endsWith("*");
      (hi ? part.slice(1, -1) : part).split(/\s+/).filter(Boolean).forEach((w) => out.push({ w, hi }));
    });
    return out;
  }, [data.text]);
  const [ref, p] = useScrollProgress<HTMLDivElement>();
  const reduced = useReducedMotion();
  const lit = reduced ? 1 : Math.min(1, Math.max(0, (p - 0.18) / 0.4));
  return (
    <Section data={data}>
      <div ref={ref} className="dl-container">
        <div className="mx-auto max-w-6xl">
          {data.eyebrow && <p className="dl-eyebrow mb-8">{data.eyebrow}</p>}
          <p className="font-heading text-[2.1rem] font-medium leading-[1.08] tracking-[-0.04em] sm:text-[3.2rem] lg:text-[4.4rem]">
            {words.map(({ w, hi }, i) => {
              const on = lit * words.length > i;
              return <span key={i} className="transition-colors duration-500" style={{ color: on ? (hi ? "rgb(var(--ink))" : "rgb(var(--muted))") : "rgb(var(--ink) / .12)" }}>{w} </span>;
            })}
          </p>
          {data.attribution && <p className="mt-10 text-[15px] text-muted">{data.attribution}</p>}
        </div>
      </div>
    </Section>
  );
}

export function Marquee({ data }: { data: SectionData }) {
  const items = splitLines(data.items);
  if (!items.length) return null;
  const dur = data.speed === "slow" ? "70s" : data.speed === "fast" ? "26s" : "44s";
  const tone = data._bg === "sun" ? "tone-sun" : data._bg === "green" ? "tone-green" : data._bg === "ink" ? "tone-ink" : "";
  const row = (hidden?: boolean) => (
    <div className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {items.map((w, i) => <span key={i} className="flex items-center font-heading text-[1.6rem] font-medium tracking-[-0.03em] sm:text-[2.2rem]"><span className="px-7">{w}</span><Icon name="plus" size={18} strokeWidth={1.5} className="text-muted" /></span>)}
    </div>
  );
  return (
    <section id={data._anchor || undefined} className={cx("overflow-hidden border-y border-ink/10 py-5", tone)}>
      <div className="flex w-max animate-marquee hover:[animation-play-state:paused]" style={{ animationDuration: dur, animationDirection: data.reverse ? "reverse" : "normal" }}>{row()}{row(true)}</div>
    </section>
  );
}

export function Experience({ data }: { data: SectionData }) {
  const items: { role: string; org: string; period: string; location: string; text: string; points: string; current: boolean }[] = data.items || [];
  const [ref, p] = useScrollProgress<HTMLOListElement>();
  const fill = useReducedMotion() ? 1 : Math.min(1, Math.max(0, (p - 0.2) / 0.55));
  return (
    <Section data={data}>
      <div className="dl-container grid gap-12 lg:grid-cols-[minmax(0,.85fr)_minmax(0,1.4fr)] lg:gap-20">
        <div className="lg:sticky lg:top-32 lg:self-start"><SectionHead eyebrow={data.eyebrow} title={data.title} accent={data.titleAccent} intro={data.intro} className="!mb-0" /></div>
        <ol ref={ref} className="relative pl-9 sm:pl-12">
          <span aria-hidden className="absolute left-[7px] top-2 bottom-2 w-px bg-ink/10" />
          <span aria-hidden className="absolute left-[7px] top-2 w-px bg-ink transition-[height] duration-300" style={{ height: `calc(${fill * 100}% - 16px)` }} />
          {items.map((e, i) => (
            <li key={i} className="dl-reveal relative pb-14 last:pb-0" style={delay(i, 60)}>
              <span className={cx("absolute -left-9 top-1.5 flex h-[15px] w-[15px] items-center justify-center rounded-full sm:-left-12", e.current ? "bg-accent" : "bg-paper ring-1 ring-ink/25")}>{e.current && <span className="h-full w-full animate-ping rounded-full bg-accent/60" />}</span>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted"><span className="font-medium text-ink">{e.period}</span>{e.location && <span>{e.location}</span>}</div>
              <h3 className="dl-h3 mt-3 sm:!text-[1.75rem]">{e.role}</h3>
              {e.org && <p className="mt-1 text-[15px] font-medium text-ink/70">{e.org}</p>}
              {e.text && <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-muted">{e.text}</p>}
              {splitLines(e.points).length > 0 && <div className="mt-5 flex flex-wrap gap-1.5">{splitLines(e.points).map((pt) => <span key={pt} className="dl-chip">{pt}</span>)}</div>}
            </li>
          ))}
        </ol>
      </div>
    </Section>
  );
}

export function Features({ data }: { data: SectionData }) {
  const items: { icon: string; title: string; text: string; href: string }[] = data.items || [];
  const cols = { "2": "md:grid-cols-2", "3": "md:grid-cols-2 lg:grid-cols-3", "4": "sm:grid-cols-2 lg:grid-cols-4" }[String(data.columns || "3")] || "md:grid-cols-3";
  const style = data.style || "cards";
  return (
    <Section data={data}>
      <div className="dl-container">
        <SectionHead eyebrow={data.eyebrow} title={data.title} accent={data.titleAccent} intro={data.intro} />
        <div className={cx("grid", style === "cards" ? "gap-4" : "gap-x-10 gap-y-12", cols)}>
          {items.map((it, i) => {
            const body = (
              <>
                {style === "numbered" ? <span className="font-heading text-[3.2rem] font-medium leading-none tracking-[-0.05em] text-ink/15">{pad2(i + 1)}</span>
                  : <span className={cx("flex h-11 w-11 items-center justify-center rounded-[13px] transition-colors duration-500", style === "cards" ? "bg-sunken group-hover:bg-ink group-hover:text-paper" : "bg-surface shadow-inset")}><Icon name={it.icon} size={19} strokeWidth={1.7} /></span>}
                <h3 className={cx("text-[1.25rem] font-medium leading-snug tracking-[-0.025em]", style === "cards" ? "mt-10" : "mt-6")}>{it.title}</h3>
                {it.text && <p className="mt-2 text-[15px] leading-relaxed text-muted">{it.text}</p>}
              </>
            );
            const cls = cx("dl-reveal group block", style === "cards" ? "dl-card-hard p-7" : style === "minimal" ? "border-t border-ink/10 pt-6" : "border-t border-ink/10 pt-6");
            return it.href ? <SmartLink key={i} href={it.href} className={cls} style={delay(i % 3)}>{body}</SmartLink> : <div key={i} className={cls} style={delay(i % 3)}>{body}</div>;
          })}
        </div>
      </div>
    </Section>
  );
}

export function Process({ data }: { data: SectionData }) {
  const steps: { title: string; text: string }[] = data.steps || [];
  return (
    <Section data={data}>
      <div className="dl-container">
        <SectionHead eyebrow={data.eyebrow} title={data.title} accent={data.titleAccent} intro={data.intro} />
        <ol className="relative grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          <span aria-hidden className="absolute left-0 right-0 top-[22px] hidden h-px bg-ink/10 lg:block" />
          {steps.map((s, i) => (
            <li key={i} className="dl-reveal relative" style={delay(i, 120)}>
              <span className="relative flex h-11 w-11 items-center justify-center rounded-full bg-ink font-mono text-[13px] text-paper ring-8 ring-paper">{pad2(i + 1)}</span>
              <h3 className="mt-7 text-[1.3rem] font-medium tracking-[-0.025em]">{s.title}</h3>
              {s.text && <p className="mt-2 max-w-xs text-[15px] leading-relaxed text-muted">{s.text}</p>}
            </li>
          ))}
        </ol>
      </div>
    </Section>
  );
}

/** Every technology on a slowly turning sphere. Drag to spin it. */
function TechSphere({ words }: { words: string[] }) {
  const box = useRef<HTMLDivElement>(null);
  const els = useRef<(HTMLSpanElement | null)[]>([]);
  const pts = useMemo(() => words.map((_, i) => {
    const y = 1 - ((i + 0.5) / words.length) * 2, r = Math.sqrt(1 - y * y), t = i * Math.PI * (3 - Math.sqrt(5));
    return [Math.cos(t) * r, y, Math.sin(t) * r];
  }), [words]);
  useEffect(() => {
    const el = box.current; if (!el) return;
    const reduced = prefersReducedMotion();
    let ax = -0.25, ay = 0, vx = 0, vy = reduced ? 0 : 0.0035, drag: { x: number; y: number } | null = null, raf = 0, visible = true;
    const draw = () => {
      const R = el.clientWidth * 0.4;
      const [sx, cx_, sy, cy] = [Math.sin(ax), Math.cos(ax), Math.sin(ay), Math.cos(ay)];
      pts.forEach(([x, y, z], i) => {
        const x1 = x * cy + z * sy, z1 = -x * sy + z * cy, y2 = y * cx_ - z1 * sx, z2 = y * sx + z1 * cx_;
        const s = 0.62 + (z2 + 1) * 0.28, e = els.current[i];
        if (e) { e.style.transform = `translate(-50%, -50%) translate3d(${x1 * R}px, ${y2 * R}px, 0) scale(${s})`; e.style.opacity = String(0.18 + ((z2 + 1) / 2) * 0.82); e.style.zIndex = String(Math.round((z2 + 1) * 50)); }
      });
    };
    const loop = () => { if (!drag) { ay += vy; ax += vx; vx *= 0.95; if (!reduced) vy += (0.0035 - vy) * 0.02; } draw(); raf = visible ? requestAnimationFrame(loop) : 0; };
    const down = (e: PointerEvent) => { drag = { x: e.clientX, y: e.clientY }; el.setPointerCapture(e.pointerId); };
    const move = (e: PointerEvent) => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag = { x: e.clientX, y: e.clientY }; vy = dx * 0.004; vx = -dy * 0.004; ay += vy; ax += vx; };
    const up = () => { drag = null; };
    const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible && !raf) raf = requestAnimationFrame(loop); });
    io.observe(el);
    el.addEventListener("pointerdown", down); el.addEventListener("pointermove", move); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
    draw();
    return () => { cancelAnimationFrame(raf); io.disconnect(); el.removeEventListener("pointerdown", down); el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up); };
  }, [pts]);
  return (
    <div ref={box} className="relative mx-auto aspect-square w-full max-w-[560px] cursor-grab touch-none select-none active:cursor-grabbing" aria-hidden>
      <div className="absolute inset-[10%] rounded-full bg-[radial-gradient(circle_at_50%_40%,rgb(var(--surface)),transparent_70%)]" />
      <p className="absolute inset-x-0 -bottom-8 text-center text-sm text-muted"><span className="font-heading text-[1.4rem] font-medium tracking-[-0.03em] text-ink">{words.length}</span> tools in daily use</p>
      {words.map((w, i) => (
        <span key={w + i} ref={(n) => { els.current[i] = n; }} className="absolute left-1/2 top-1/2 whitespace-nowrap rounded-full bg-surface px-3 py-1.5 text-[13.5px] font-medium shadow-card will-change-transform">{w}</span>
      ))}
    </div>
  );
}

export function TechStack({ data }: { data: SectionData }) {
  const groups: { icon?: string; title: string; items: string }[] = data.groups || [];
  const words = useMemo(() => [...new Set(groups.flatMap((g) => splitLines(g.items)))], [groups]);
  const orbit = data.showOrbit !== false && words.length > 6;
  return (
    <Section data={data}>
      <div className="dl-container">
        <div className={cx("grid items-center gap-10", orbit && "lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]")}>
          <SectionHead eyebrow={data.eyebrow} title={data.title} accent={data.titleAccent} intro={orbit ? <p className="dl-lead mt-6">{data.intro || "Drag the sphere to look around."}{data.intro && <span className="mt-2 block text-sm">Drag the sphere to look around.</span>}</p> : data.intro} className="!mb-0" />
          {orbit && <div className="dl-reveal"><TechSphere words={words} /></div>}
        </div>
        <div className="mt-16 grid gap-x-8 gap-y-10 border-t border-ink/10 pt-12 sm:grid-cols-2 lg:grid-cols-3">
          {groups.map((g, i) => (
            <div key={i} className="dl-reveal" style={delay(i % 3)}>
              <p className="flex items-center gap-2.5 font-heading text-[1.15rem] font-medium tracking-[-0.02em]"><Icon name={g.icon || "box"} size={17} className="text-muted" />{g.title}</p>
              <p className="mt-3 text-[15px] leading-[1.8] text-muted">{splitLines(g.items).join(", ")}</p>
            </div>
          ))}
        </div>
      </div>
    </Section>
  );
}

export function Faq({ data }: { data: SectionData }) {
  const items: { q: string; a: string }[] = data.items || [];
  const [open, setOpen] = useState<number | null>(0);
  return (
    <Section data={data}>
      <div className="dl-container grid gap-12 lg:grid-cols-[minmax(0,.8fr)_minmax(0,1.3fr)]">
        <SectionHead eyebrow={data.eyebrow} title={data.title} accent={data.titleAccent} intro={data.intro} className="lg:!mb-0" />
        <div className="space-y-2">
          {items.map((it, i) => (
            <div key={i} className="dl-reveal rounded-[20px] bg-surface shadow-card">
              <button type="button" onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i} className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left text-[1.1rem] font-medium tracking-[-0.015em]">
                {it.q}<span className={cx("flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition duration-500", open === i ? "rotate-45 bg-ink text-paper" : "bg-sunken")}><Icon name="plus" size={16} /></span>
              </button>
              <div className="grid transition-[grid-template-rows] duration-500 ease-out" style={{ gridTemplateRows: open === i ? "1fr" : "0fr" }}>
                <div className="overflow-hidden"><p className="px-6 pb-6 text-[15px] leading-relaxed text-muted">{it.a}</p></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Section>
  );
}

export function RichText({ data }: { data: SectionData }) {
  return (
    <Section data={data}>
      <div className={cx("dl-container", data.width !== "wide" && "max-w-3xl")}>
        {data.eyebrow && <p className="dl-eyebrow mb-5">{data.eyebrow}</p>}
        {data.title && <h2 className="dl-h2">{data.title}</h2>}
        <Rich html={data.body} className="mt-8" />
      </div>
    </Section>
  );
}

/* ---------------------------------------------------------- social proof --- */
export function Logos({ data }: { data: SectionData }) {
  const logos: { image: string; name: string; url: string }[] = data.logos || [];
  if (!logos.length) return null;
  const item = (l: typeof logos[number], k: string) => (
    <SmartLink key={k} href={l.url} className={cx("flex h-16 shrink-0 items-center justify-center px-8 transition duration-500", data.grayscale && "opacity-55 grayscale hover:opacity-100 hover:grayscale-0")}>
      {l.image ? <Img src={l.image} alt={l.name} className="max-h-9 w-auto" /> : <span className="font-heading text-xl font-medium tracking-[-0.03em]">{l.name}</span>}
    </SmartLink>
  );
  return (
    <Section data={{ _spacing: "compact", ...data }}>
      <div className="dl-container">
        {data.title && <p className="mb-6 text-center text-sm text-muted">{data.title}</p>}
        {data.style === "marquee" ? <div className="overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_15%,#000_85%,transparent)]"><div className="flex w-max animate-marquee">{logos.map((l, i) => item(l, `a${i}`))}{logos.map((l, i) => item(l, `b${i}`))}</div></div>
          : <div className="flex flex-wrap items-center justify-center gap-2 border-y border-ink/10 py-4">{logos.map((l, i) => item(l, String(i)))}</div>}
      </div>
    </Section>
  );
}

export function Stats({ data }: { data: SectionData }) {
  const items: { value: string; label: string }[] = data.items || [];
  return (
    <Section data={{ _spacing: "compact", ...data }}>
      <div className="dl-container">
        {(data.eyebrow || data.title) && <div className="mb-10">{data.eyebrow && <p className="dl-eyebrow mb-5">{data.eyebrow}</p>}{data.title && <h2 className="text-3xl">{data.title}</h2>}</div>}
        <dl className="grid grid-cols-2 gap-x-8 gap-y-10 lg:grid-cols-4">
          {items.map((s, i) => (
            <div key={i} className="dl-reveal border-t border-ink/15 pt-5" style={delay(i)}>
              <dd className="font-heading text-[3.2rem] font-medium leading-none tracking-[-0.05em] sm:text-[4.2rem]"><CountUp value={s.value} /></dd>
              <dt className="mt-3 text-[14px] text-muted">{s.label}</dt>
            </div>
          ))}
        </dl>
      </div>
    </Section>
  );
}

function Avatar({ name, image, size = 48 }: { name: string; image?: string; size?: number }) {
  return image ? <Img src={image} alt={name} className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />
    : <span className="flex shrink-0 items-center justify-center rounded-full bg-ink font-heading font-medium text-paper" style={{ width: size, height: size }}>{(name || "?").slice(0, 1)}</span>;
}

export function Testimonials({ data }: { data: SectionData }) {
  const items: { quote: string; author: string; role: string; company: string; image: string }[] = (data.items || []).filter((t: any) => t?.quote);
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (data.layout === "grid" || items.length < 2 || paused) return;
    const t = window.setInterval(() => setI((x) => (x + 1) % items.length), 7000);
    return () => window.clearInterval(t);
  }, [items.length, paused, data.layout]);
  if (!items.length) return null;
  const cur = items[i % items.length];
  const who = (t: typeof cur) => [t.role, t.company].filter(Boolean).join(", ");
  return (
    <Section data={data}>
      <div className="dl-container">
        <SectionHead eyebrow={data.eyebrow} title={data.title} accent={data.titleAccent} align={data.layout === "grid" ? "left" : "center"} />
        {data.layout === "grid" ? (
          <div className="grid gap-4 md:grid-cols-2">
            {items.map((t, k) => (
              <figure key={k} className="dl-reveal dl-card flex flex-col justify-between p-8" style={delay(k % 2)}>
                <blockquote className="text-[1.1rem] leading-relaxed">“{t.quote}”</blockquote>
                <figcaption className="mt-8 flex items-center gap-3"><Avatar name={t.author} image={t.image} size={42} /><span><span className="block font-medium">{t.author}</span><span className="block text-sm text-muted">{who(t)}</span></span></figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <figure className="dl-reveal mx-auto max-w-4xl text-center" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
            <blockquote key={i} className="animate-fade font-heading text-[1.8rem] font-medium leading-[1.2] tracking-[-0.03em] sm:text-[2.6rem]">“{cur.quote}”</blockquote>
            <figcaption className="mt-10 flex items-center justify-center gap-3"><Avatar name={cur.author} image={cur.image} /><span className="text-left"><span className="block font-medium">{cur.author}</span><span className="block text-sm text-muted">{who(cur)}</span></span></figcaption>
            {items.length > 1 && (
              <div className="mt-10 flex items-center justify-center gap-3">
                <button type="button" aria-label="Previous testimonial" onClick={() => setI((i - 1 + items.length) % items.length)} className="flex h-11 w-11 items-center justify-center rounded-full bg-surface shadow-inset hover:bg-ink hover:text-paper"><Icon name="arrow-left" size={16} /></button>
                <div className="flex gap-1.5">{items.map((_, k) => <button key={k} type="button" aria-label={`Testimonial ${k + 1}`} onClick={() => setI(k)} className={cx("h-1.5 rounded-full transition-all duration-500", k === i ? "w-8 bg-ink" : "w-1.5 bg-ink/20")} />)}</div>
                <button type="button" aria-label="Next testimonial" onClick={() => setI((i + 1) % items.length)} className="flex h-11 w-11 items-center justify-center rounded-full bg-surface shadow-inset hover:bg-ink hover:text-paper"><Icon name="arrow-right" size={16} /></button>
              </div>
            )}
          </figure>
        )}
      </div>
    </Section>
  );
}

/* ------------------------------------------------------------ conversion --- */
const PANEL: Record<string, string> = { sun: "bg-sun", green: "bg-primary", ink: "bg-sunken", rose: "bg-rose" };

/** Black card with the ask on the left, the illustration on a colour panel on the right. */
export function Cta({ data }: { data: SectionData }) {
  const { theme } = useTheme();
  const portrait = data.showPortrait !== false;
  return (
    <Section data={{ _bg: "paper", ...data }}>
      <div className="dl-container">
        <div className={cx("dl-reveal grid gap-2", portrait && "lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]")}>
          <div className="tone-ink flex flex-col justify-between rounded-card p-8 sm:p-12">
            <div>
              {data.eyebrow && <p className="dl-eyebrow mb-6 !bg-surface">{data.eyebrow}</p>}
              <Title title={data.title} accent={data.titleAccent} className="!text-[2.3rem] sm:!text-[3.2rem]" />
              {data.text && <p className="mt-5 max-w-md text-[1.02rem] leading-relaxed text-muted">{data.text}</p>}
            </div>
            <div className="mt-12">
              <div className="flex flex-wrap gap-3">
                {data.primaryLabel && <SmartLink href={data.primaryHref} className="group dl-btn !min-h-[52px] bg-[#fff] !pr-1.5 text-[#000] hover:bg-[#e8e8e6]">{data.primaryLabel}<span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#000] text-[#fff] transition duration-300 group-hover:-rotate-45"><Icon name="arrow-right" size={16} /></span></SmartLink>}
                {data.secondaryLabel && <SmartLink href={data.secondaryHref} className="dl-btn !min-h-[52px] text-ink ring-1 ring-ink/20 hover:bg-ink/10">{data.secondaryLabel}</SmartLink>}
              </div>
              {data.note && <p className="mt-4 text-[13px] text-muted">{data.note}</p>}
            </div>
          </div>
          {portrait && (
            <div className={cx("relative min-h-[360px] overflow-hidden rounded-card", PANEL[String(data.style || "sun")] || PANEL.sun)}>
              <div className="dl-dots absolute inset-0 opacity-40" />
              <img src={assetUrl(theme.portrait)} alt="" aria-hidden className="absolute bottom-0 left-1/2 w-[min(88%,520px)] -translate-x-[44%] transition-transform duration-[1200ms] ease-out hover:-translate-y-2" />
            </div>
          )}
        </div>
      </div>
    </Section>
  );
}

export function Contact({ data }: { data: SectionData }) {
  const { theme } = useTheme();
  const c = theme.contactInfo;
  const items = [
    { icon: "mail", title: "Email", lines: [c.email, c.supportEmail].filter(Boolean), href: c.email ? `mailto:${c.email}` : "" },
    { icon: "phone", title: "Phone", lines: [c.phone].filter(Boolean), href: telHref(c.phone) },
    ...(c.whatsapp ? [{ icon: "message-circle", title: "WhatsApp", lines: [c.whatsapp], href: `https://wa.me/${c.whatsapp.replace(/\D/g, "")}` }] : []),
    { icon: "clock", title: "Working hours", lines: [c.hours].filter(Boolean), href: "" },
    { icon: "map-pin", title: "Based in", lines: String(c.address || "").split("\n").filter(Boolean), href: "" },
  ].filter((x) => x.lines.length);
  return (
    <Section data={data} className="!pt-36 lg:!pt-44">
      <div className="dl-container">
        <SectionHead eyebrow={data.eyebrow} title={data.title} accent={data.titleAccent} intro={data.intro} align="center" as="h1" />
        <div className={cx("grid gap-2", data.showForm !== false && "lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]")}>
          {data.showForm !== false && (
            <div className="dl-reveal dl-card p-6 sm:p-10">
              {data.formTitle && <h3 className="mb-7 text-[1.6rem] font-medium tracking-[-0.03em]">{data.formTitle}</h3>}
              <ContactForm />
            </div>
          )}
          <div className="dl-reveal relative min-h-[420px] overflow-hidden rounded-card bg-primary" style={delay(1)}>
            <div className="dl-dots absolute inset-0 opacity-30" />
            <img src={assetUrl(theme.portrait)} alt="" aria-hidden className="absolute bottom-0 left-1/2 w-[92%] -translate-x-[44%]" />
            <div className="absolute left-4 top-4"><span className="dl-sticker"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />{theme.profile?.available ? "Replying within a working day" : "Replies may take a little longer"}</span></div>
          </div>
        </div>
        <div className="mt-14 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {items.slice(0, 4).map((k, i) => (
            <SmartLink key={k.title} href={k.href} className="dl-reveal group flex flex-col items-center text-center" style={delay(i)}>
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-surface shadow-card transition duration-500 group-hover:bg-ink group-hover:text-paper"><Icon name={k.icon} size={18} /></span>
              <p className="mt-4 text-[1.05rem] font-medium">{k.title}</p>
              {k.lines.map((l) => <p key={l} className="break-words text-[14px] text-muted">{l}</p>)}
            </SmartLink>
          ))}
        </div>
        <div className="mt-12 flex justify-center"><SocialIcons /></div>
        {data.showMap && c.mapEmbedUrl && <iframe title="Map" src={c.mapEmbedUrl} loading="lazy" className="mt-12 h-80 w-full rounded-card" />}
      </div>
    </Section>
  );
}

export function BookingSection({ data }: { data: SectionData }) {
  const only = String(data.types || "").split(",").map((s) => s.trim()).filter(Boolean);
  return (
    <Section data={data}>
      <div className="dl-container">
        <SectionHead eyebrow={data.eyebrow} title={data.title} accent={data.titleAccent} intro={data.intro} />
        <div className="dl-reveal"><BookingWizard only={only.length ? only : undefined} /></div>
      </div>
    </Section>
  );
}

export function Newsletter({ data }: { data: SectionData }) {
  return (
    <Section data={data}>
      <div className="dl-container">
        <div className="dl-reveal dl-card grid items-center gap-8 p-8 sm:p-12 lg:grid-cols-2 lg:p-16">
          <div>{data.eyebrow && <p className="dl-eyebrow mb-5">{data.eyebrow}</p>}<Title title={data.title} accent={data.titleAccent} className="!text-[2.3rem] sm:!text-[2.8rem]" />{data.text && <p className="mt-4 max-w-md text-muted">{lines(data.text)}</p>}</div>
          <NewsletterForm buttonLabel={data.buttonLabel || "Subscribe"} source="section" />
        </div>
      </div>
    </Section>
  );
}

