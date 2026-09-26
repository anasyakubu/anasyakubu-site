import { useEffect, useState, type ReactNode } from "react";
import { assetUrl } from "../../lib/api";
import { cx, lines, pad2, telHref } from "../../lib/utils";
import { useTheme } from "../../theme/ThemeContext";
import { Icon } from "../ui/Icon";
import { BookingWizard } from "../site/Booking";
import { ContactForm } from "../site/ContactForm";
import { NewsletterForm } from "../site/Newsletter";
import { Buttons, Img, Rich, Section, SectionHead, SmartLink, SocialIcons, Title, type SectionData } from "../site/ui";

export { GitHub } from "./GitHub";
const TINT = ["bg-sun", "bg-rose", "bg-primary text-[#FFFCF6]", "bg-[#FFFCF6]"];
const splitLines = (s?: string) => String(s || "").split("\n").map((x) => x.trim()).filter(Boolean);

/* --------------------------------------------------------------- content --- */
export function Split({ data }: { data: SectionData }) {
  const points = splitLines(data.points);
  const stats: { value: string; label: string }[] = data.stats || [];
  const cutout = data.imageStyle === "cutout";
  return (
    <Section data={data}>
      <div className="dl-container grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
        <div className={cx("dl-reveal relative", data.reverse && "lg:order-first", !data.reverse && "lg:order-last")}>
          {cutout ? (
            <div className="relative mx-auto aspect-square max-w-md">
              <div className="absolute inset-[7%] rounded-full border-2 border-ink bg-sun shadow-hard-lg" />
              <Img src={data.image} alt="" className="absolute bottom-0 left-1/2 w-[95%] -translate-x-[45%]" />
            </div>
          ) : (
            <div className="overflow-hidden rounded-[calc(var(--dl-radius)*1.4)] border-2 border-ink shadow-hard-lg"><Img src={data.image} alt="" className="aspect-[4/3.4] w-full object-cover" /></div>
          )}
          {data.imageCaption && <span className="dl-sticker absolute -bottom-4 left-6 z-10 bg-sun shadow-hard-sm">{data.imageCaption}</span>}
        </div>
        <div className="dl-reveal">
          {data.eyebrow && <p className="dl-eyebrow">{data.eyebrow}</p>}
          <Title title={data.title} accent={data.titleAccent} className="mt-5" />
          <Rich html={data.body} className="mt-6 !text-[1.05rem] text-muted" />
          {points.length > 0 && (
            <ul className="mt-7 grid gap-3 sm:grid-cols-2">
              {points.map((p) => <li key={p} className="flex items-start gap-2.5 text-[15px] font-medium"><span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-sun text-[#111010]"><Icon name="check" size={11} strokeWidth={3.5} /></span>{p}</li>)}
            </ul>
          )}
          {stats.length > 0 && <div className="mt-8 flex flex-wrap gap-8">{stats.map((s) => <div key={s.label}><p className="font-heading text-4xl font-extrabold tracking-tight">{s.value}</p><p className="font-mono text-[11px] uppercase tracking-wider text-muted">{s.label}</p></div>)}</div>}
          <Buttons primary={[data.primaryLabel, data.primaryHref]} secondary={[data.secondaryLabel, data.secondaryHref]} className="mt-9" />
        </div>
      </div>
    </Section>
  );
}

/** *word* → highlighted marker words. */
function marked(text: string): ReactNode[] {
  return String(text || "").split(/(\*[^*]+\*)/g).map((part, i) => part.startsWith("*") && part.endsWith("*") ? <span key={i} className="dl-accent">{part.slice(1, -1)}</span> : <span key={i}>{part}</span>);
}

export function Statement({ data }: { data: SectionData }) {
  return (
    <Section data={data}>
      <div className="dl-container">
        <div className="dl-reveal mx-auto max-w-5xl">
          {data.eyebrow && <p className="dl-eyebrow">{data.eyebrow}</p>}
          <p className="mt-6 font-heading text-[2.1rem] font-bold leading-[1.08] tracking-[-0.035em] text-ink sm:text-5xl lg:text-[4rem]">{marked(data.text)}</p>
          {data.attribution && <p className="mt-8 font-mono text-sm text-muted">— {data.attribution}</p>}
        </div>
      </div>
    </Section>
  );
}

export function Marquee({ data }: { data: SectionData }) {
  const items = splitLines(data.items);
  if (!items.length) return null;
  const dur = data.speed === "slow" ? "60s" : data.speed === "fast" ? "22s" : "38s";
  const row = (hidden?: boolean) => (
    <div className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {items.map((w, i) => <span key={i} className="flex items-center font-heading text-3xl font-extrabold tracking-[-0.03em] sm:text-5xl"><span className="px-6">{w}</span><Icon name="asterisk" size={28} strokeWidth={3} className={i % 2 ? "text-rose" : "text-sun"} /></span>)}
    </div>
  );
  return (
    <section id={data._anchor || undefined} className={cx("overflow-hidden border-y-2 border-ink py-6", data._bg === "sun" ? "tone-sun" : data._bg === "green" ? "tone-green" : data._bg === "paper" ? "" : "tone-ink")}>
      <div className="flex w-max animate-marquee hover:[animation-play-state:paused]" style={{ animationDuration: dur, animationDirection: data.reverse ? "reverse" : "normal" }}>{row()}{row(true)}</div>
    </section>
  );
}

export function Experience({ data }: { data: SectionData }) {
  const items: { role: string; org: string; period: string; location: string; text: string; points: string; current: boolean }[] = data.items || [];
  return (
    <Section data={data}>
      <div className="dl-container grid gap-12 lg:grid-cols-[minmax(0,.8fr)_minmax(0,1.4fr)] lg:gap-16">
        <div className="lg:sticky lg:top-28 lg:self-start"><SectionHead eyebrow={data.eyebrow} title={data.title} accent={data.titleAccent} intro={data.intro} className="!mb-0" /></div>
        <ol className="relative border-l-2 border-ink pl-8 sm:pl-10">
          {items.map((e, i) => (
            <li key={i} className="dl-reveal relative pb-12 last:pb-0" style={{ ["--d" as string]: `${i * 60}ms` }}>
              <span className={cx("absolute -left-[45px] top-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-ink sm:-left-[53px]", e.current ? "bg-sun" : "bg-surface")}>{e.current && <span className="h-2 w-2 animate-ping rounded-full bg-primary" />}</span>
              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-muted">
                <span className={cx("rounded-full border-[1.5px] border-ink px-2 py-0.5", e.current ? "bg-sun text-[#111010]" : "bg-surface text-ink")}>{e.period}</span>{e.location && <span>{e.location}</span>}
              </div>
              <h3 className="mt-3 text-[1.55rem] leading-tight">{e.role}</h3>
              {e.org && <p className="mt-1 font-semibold text-primary dark:text-sun">{e.org}</p>}
              {e.text && <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-muted">{e.text}</p>}
              {splitLines(e.points).length > 0 && <div className="mt-4 flex flex-wrap gap-1.5">{splitLines(e.points).map((p) => <span key={p} className="dl-chip">{p}</span>)}</div>}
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
        <div className={cx("grid gap-6", cols)}>
          {items.map((it, i) => {
            const body = (
              <>
                {style === "numbered" ? <span className="font-heading text-5xl font-extrabold text-ink/15">{pad2(i + 1)}</span>
                  : <span className={cx("flex h-12 w-12 items-center justify-center rounded-full border-2 border-ink text-[#111010]", TINT[i % 4])}><Icon name={it.icon} size={21} strokeWidth={2} /></span>}
                <h3 className="mt-5 text-[1.25rem] leading-snug">{it.title}</h3>
                {it.text && <p className="mt-2 text-[15px] leading-relaxed text-muted">{it.text}</p>}
              </>
            );
            const cls = cx("dl-reveal block", style === "minimal" ? "border-t-2 border-ink pt-6" : "dl-card-hard p-6");
            return it.href ? <SmartLink key={i} href={it.href} className={cx(cls, "group")}>{body}</SmartLink> : <div key={i} className={cls} style={{ ["--d" as string]: `${i * 60}ms` }}>{body}</div>;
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
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => (
            <li key={i} className="dl-reveal relative rounded-[var(--dl-radius)] border-2 border-ink bg-surface p-6" style={{ ["--d" as string]: `${i * 70}ms` }}>
              <span className={cx("flex h-10 w-10 items-center justify-center rounded-full border-2 border-ink font-mono text-sm font-semibold text-[#111010]", TINT[i % 4])}>{pad2(i + 1)}</span>
              <h3 className="mt-5 text-xl">{s.title}</h3>
              {s.text && <p className="mt-2 text-[15px] leading-relaxed text-muted">{s.text}</p>}
              {i < steps.length - 1 && <Icon name="arrow-right" size={20} strokeWidth={2.4} className="absolute -right-[18px] top-1/2 z-10 hidden -translate-y-1/2 rounded-full bg-paper lg:block" />}
            </li>
          ))}
        </ol>
      </div>
    </Section>
  );
}

export function TechStack({ data }: { data: SectionData }) {
  const groups: { icon?: string; title: string; items: string }[] = data.groups || [];
  return (
    <Section data={data}>
      <div className="dl-container">
        <SectionHead eyebrow={data.eyebrow} title={data.title} accent={data.titleAccent} intro={data.intro} />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {groups.map((g, i) => (
            <div key={i} className="dl-reveal rounded-[var(--dl-radius)] border-2 border-ink bg-surface p-5" style={{ ["--d" as string]: `${(i % 3) * 60}ms` }}>
              <div className="flex items-center gap-2.5"><span className={cx("flex h-8 w-8 items-center justify-center rounded-full border-2 border-ink text-[#111010]", TINT[i % 4])}><Icon name={g.icon || "box"} size={15} strokeWidth={2.2} /></span><p className="font-heading text-lg font-bold">{g.title}</p></div>
              <div className="mt-4 flex flex-wrap gap-1.5">{splitLines(g.items).map((t) => <span key={t} className="rounded-lg border-[1.5px] border-ink/70 bg-paper px-2.5 py-1 font-mono text-[12px] text-ink transition hover:bg-sun hover:text-[#111010]">{t}</span>)}</div>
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
        <div className="space-y-3">
          {items.map((it, i) => (
            <div key={i} className={cx("dl-reveal rounded-[var(--dl-radius)] border-2 border-ink bg-surface transition", open === i && "shadow-hard")}>
              <button type="button" onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i} className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-heading text-lg font-bold">
                {it.q}<span className={cx("flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-ink transition", open === i ? "rotate-45 bg-sun text-[#111010]" : "")}><Icon name="plus" size={16} strokeWidth={2.4} /></span>
              </button>
              {open === i && <p className="animate-fade px-5 pb-5 text-[15px] leading-relaxed text-muted">{it.a}</p>}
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
        {data.eyebrow && <p className="dl-eyebrow">{data.eyebrow}</p>}
        {data.title && <h2 className="dl-h2 mt-4">{data.title}</h2>}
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
    <SmartLink key={k} href={l.url} className={cx("flex h-16 shrink-0 items-center justify-center px-8 transition", data.grayscale && "opacity-60 grayscale hover:opacity-100 hover:grayscale-0")}>
      {l.image ? <Img src={l.image} alt={l.name} className="max-h-10 w-auto" /> : <span className="font-heading text-xl font-bold">{l.name}</span>}
    </SmartLink>
  );
  return (
    <Section data={{ _spacing: "compact", ...data }}>
      <div className="dl-container">
        {data.title && <p className="mb-6 text-center font-mono text-xs uppercase tracking-[0.14em] text-muted">{data.title}</p>}
        {data.style === "marquee" ? <div className="overflow-hidden"><div className="flex w-max animate-marquee">{logos.map((l, i) => item(l, `a${i}`))}{logos.map((l, i) => item(l, `b${i}`))}</div></div>
          : <div className="flex flex-wrap items-center justify-center gap-2">{logos.map((l, i) => item(l, String(i)))}</div>}
      </div>
    </Section>
  );
}

export function Stats({ data }: { data: SectionData }) {
  const items: { value: string; label: string }[] = data.items || [];
  return (
    <Section data={{ _spacing: "compact", ...data }}>
      <div className="dl-container">
        {(data.eyebrow || data.title) && <div className="mb-8">{data.eyebrow && <p className="dl-eyebrow">{data.eyebrow}</p>}{data.title && <h2 className="mt-3 text-3xl">{data.title}</h2>}</div>}
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-[var(--dl-radius)] border-2 border-ink bg-ink lg:grid-cols-4">
          {items.map((s, i) => (
            <div key={i} className="dl-reveal bg-surface p-6 sm:p-8" style={{ ["--d" as string]: `${i * 60}ms` }}>
              <dd className="font-heading text-4xl font-extrabold tracking-[-0.04em] sm:text-5xl">{s.value}</dd>
              <dt className="mt-2 font-mono text-[11px] uppercase tracking-wider text-muted">{s.label}</dt>
            </div>
          ))}
        </dl>
      </div>
    </Section>
  );
}

function Avatar({ name, image, size = 48 }: { name: string; image?: string; size?: number }) {
  return image ? <Img src={image} alt={name} className="shrink-0 rounded-full border-2 border-ink object-cover" style={{ width: size, height: size }} />
    : <span className="flex shrink-0 items-center justify-center rounded-full border-2 border-ink bg-sun font-heading font-bold text-[#111010]" style={{ width: size, height: size }}>{(name || "?").slice(0, 1)}</span>;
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
          <div className="grid gap-6 md:grid-cols-2">
            {items.map((t, k) => (
              <figure key={k} className="dl-reveal dl-card-hard flex flex-col justify-between p-7">
                <blockquote className="text-[1.05rem] leading-relaxed">“{t.quote}”</blockquote>
                <figcaption className="mt-6 flex items-center gap-3"><Avatar name={t.author} image={t.image} size={42} /><span><span className="block font-semibold">{t.author}</span><span className="block text-sm text-muted">{who(t)}</span></span></figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <figure className="dl-reveal mx-auto max-w-3xl text-center" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
            <blockquote key={i} className="animate-fade font-heading text-[1.7rem] font-bold leading-snug tracking-[-0.02em] sm:text-4xl">“{cur.quote}”</blockquote>
            <figcaption className="mt-8 flex items-center justify-center gap-3"><Avatar name={cur.author} image={cur.image} /><span className="text-left"><span className="block font-semibold">{cur.author}</span><span className="block text-sm text-muted">{who(cur)}</span></span></figcaption>
            {items.length > 1 && (
              <div className="mt-8 flex items-center justify-center gap-3">
                <button type="button" aria-label="Previous" onClick={() => setI((i - 1 + items.length) % items.length)} className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-ink bg-surface"><Icon name="arrow-left" size={16} /></button>
                <div className="flex gap-1.5">{items.map((_, k) => <button key={k} type="button" aria-label={`Testimonial ${k + 1}`} onClick={() => setI(k)} className={cx("h-2.5 rounded-full border-[1.5px] border-ink transition-all", k === i ? "w-7 bg-sun" : "w-2.5 bg-surface")} />)}</div>
                <button type="button" aria-label="Next" onClick={() => setI((i + 1) % items.length)} className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-ink bg-surface"><Icon name="arrow-right" size={16} /></button>
              </div>
            )}
          </figure>
        )}
      </div>
    </Section>
  );
}

/* ------------------------------------------------------------ conversion --- */
export function Cta({ data }: { data: SectionData }) {
  const { theme } = useTheme();
  const tone = { sun: "tone-sun", green: "tone-green", ink: "tone-ink", rose: "bg-rose text-[#111010]" }[String(data.style || "sun")] || "tone-sun";
  return (
    <Section data={{ _bg: "paper", ...data }}>
      <div className="dl-container">
        <div className={cx("dl-reveal grain relative grid items-end overflow-hidden rounded-[calc(var(--dl-radius)*2)] border-2 border-ink shadow-hard-lg", tone, data.showPortrait !== false && "lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]")}>
          <div className="relative z-[2] px-6 py-14 sm:px-12 lg:py-20">
            {data.eyebrow && <p className="dl-eyebrow">{data.eyebrow}</p>}
            <Title title={data.title} accent={data.titleAccent} className="mt-4" />
            {data.text && <p className="mt-5 max-w-lg text-[1.05rem] leading-relaxed text-muted">{data.text}</p>}
            <Buttons className="mt-8" primary={[data.primaryLabel, data.primaryHref]} secondary={[data.secondaryLabel, data.secondaryHref]} />
            {data.note && <p className="mt-4 font-mono text-xs text-muted">{data.note}</p>}
          </div>
          {data.showPortrait !== false && <img src={assetUrl(theme.portrait)} alt="" aria-hidden className="relative z-[2] mx-auto hidden w-full max-w-[420px] self-end lg:block" />}
        </div>
      </div>
    </Section>
  );
}

export function Contact({ data }: { data: SectionData }) {
  const { theme } = useTheme();
  const c = theme.contactInfo;
  const cards = [
    { icon: "mail", title: "Email", lines: [c.email, c.supportEmail].filter(Boolean), href: c.email ? `mailto:${c.email}` : "" },
    { icon: "phone", title: "Phone", lines: [c.phone].filter(Boolean), href: telHref(c.phone) },
    { icon: "map-pin", title: "Based in", lines: String(c.address || "").split("\n").filter(Boolean), href: "" },
    { icon: "clock", title: "Hours", lines: [c.hours].filter(Boolean), href: "" },
    ...(c.whatsapp ? [{ icon: "message-circle", title: "WhatsApp", lines: [c.whatsapp], href: `https://wa.me/${c.whatsapp.replace(/\D/g, "")}` }] : []),
  ].filter((x) => x.lines.length);
  return (
    <Section data={data}>
      <div className="dl-container grid gap-12 lg:grid-cols-[minmax(0,.9fr)_minmax(0,1.2fr)] lg:gap-16">
        <div>
          <SectionHead eyebrow={data.eyebrow} title={data.title} accent={data.titleAccent} intro={data.intro} className="!mb-10" />
          <div className="grid gap-3 sm:grid-cols-2">
            {cards.map((k) => (
              <SmartLink key={k.title} href={k.href} className={cx("dl-reveal block rounded-[var(--dl-radius)] border-2 border-ink bg-surface p-5", k.href && "transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-hard")}>
                <span className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-ink bg-sun text-[#111010]"><Icon name={k.icon} size={16} strokeWidth={2.2} /></span>
                <p className="mt-4 font-mono text-[11px] uppercase tracking-wider text-muted">{k.title}</p>
                {k.lines.map((l) => <p key={l} className="break-words font-semibold">{l}</p>)}
              </SmartLink>
            ))}
          </div>
          <SocialIcons className="mt-8" />
        </div>
        <div className="dl-reveal">
          {data.showForm !== false && (
            <div className="rounded-[calc(var(--dl-radius)*1.4)] border-2 border-ink bg-surface p-6 shadow-hard-lg sm:p-8">
              {data.formTitle && <h3 className="mb-6 text-2xl">{data.formTitle}</h3>}
              <ContactForm />
            </div>
          )}
          {data.showMap && c.mapEmbedUrl && <iframe title="Map" src={c.mapEmbedUrl} loading="lazy" className="mt-6 h-72 w-full rounded-[var(--dl-radius)] border-2 border-ink" />}
        </div>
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
        <div className="dl-reveal grid items-center gap-8 rounded-[calc(var(--dl-radius)*1.6)] border-2 border-ink bg-surface p-8 shadow-hard-lg sm:p-12 lg:grid-cols-2">
          <div>{data.eyebrow && <p className="dl-eyebrow">{data.eyebrow}</p>}<Title title={data.title} accent={data.titleAccent} className="mt-4 !text-4xl" />{data.text && <p className="mt-4 text-muted">{lines(data.text)}</p>}</div>
          <NewsletterForm buttonLabel={data.buttonLabel || "Subscribe"} source="section" />
        </div>
      </div>
    </Section>
  );
}
