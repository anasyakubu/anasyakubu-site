import { assetUrl } from "../../lib/api";
import { cx, lines } from "../../lib/utils";
import { useTheme } from "../../theme/ThemeContext";
import { Icon } from "../ui/Icon";
import { Availability, Buttons, Img, Section, Title, type SectionData } from "../site/ui";

const STICKER: Record<string, string> = { sun: "bg-sun", rose: "bg-rose", green: "bg-primary !text-[#FFFCF6]", paper: "bg-[#FFFCF6]" };
const SPOTS = ["left-[-4%] top-[16%] -rotate-6", "right-[-2%] top-[8%] rotate-6", "left-[2%] bottom-[22%] rotate-3", "right-[0%] bottom-[34%] -rotate-3", "left-[30%] top-[-2%] rotate-2"];

/** Rotating circular text badge, like a rubber stamp. */
function Stamp({ text, className }: { text: string; className?: string }) {
  const t = `${text} · ${text} · `;
  return (
    <div className={cx("pointer-events-none flex h-28 w-28 items-center justify-center rounded-full border-2 border-ink bg-surface shadow-hard sm:h-32 sm:w-32", className)} aria-hidden>
      <svg viewBox="0 0 100 100" className="absolute h-full w-full animate-spin-slow">
        <defs><path id="stamp" d="M50,50 m-36,0 a36,36 0 1,1 72,0 a36,36 0 1,1 -72,0" /></defs>
        <text className="fill-ink font-mono text-[9.5px] font-semibold uppercase" style={{ letterSpacing: "2.4px" }}><textPath href="#stamp">{t}</textPath></text>
      </svg>
      <Icon name="asterisk" size={26} strokeWidth={2.6} className="text-primary dark:text-sun" />
    </div>
  );
}

export function Hero({ data }: { data: SectionData }) {
  const { theme } = useTheme();
  const stats: { value: string; label: string }[] = data.stats || [];
  const stickers: { label: string; color: string; icon: string }[] = data.stickers || [];
  const portrait = data.image || theme.portrait;
  return (
    <Section data={data} className="!pb-0 !pt-10 lg:!pt-14" grain>
      <div className="dl-container grid items-center gap-10 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)] lg:gap-6">
        <div className="relative z-10 pb-4 lg:pb-24">
          <div className="flex flex-wrap items-center gap-3 animate-rise">
            {data.showAvailability !== false && <Availability />}
            {data.eyebrow && <span className="dl-eyebrow">{data.eyebrow}</span>}
          </div>
          <Title as="h1" title={data.title} accent={data.titleAccent} className="mt-7 animate-rise [animation-delay:80ms]" />
          {data.text && <p className="dl-lead mt-7 animate-rise [animation-delay:160ms]">{lines(data.text)}</p>}
          <Buttons primary={[data.primaryLabel, data.primaryHref]} secondary={[data.secondaryLabel, data.secondaryHref]} className="mt-9 animate-rise [animation-delay:240ms]" />
          {stats.length > 0 && (
            <dl className="mt-12 grid max-w-xl grid-cols-2 gap-px overflow-hidden rounded-[var(--dl-radius)] border-2 border-ink bg-ink sm:grid-cols-4 animate-rise [animation-delay:320ms]">
              {stats.map((s, i) => (
                <div key={i} className="bg-surface px-4 py-3.5">
                  <dd className="font-heading text-2xl font-extrabold tracking-tight text-ink">{s.value}</dd>
                  <dt className="mt-0.5 font-mono text-[10px] uppercase leading-tight tracking-wider text-muted">{s.label}</dt>
                </div>
              ))}
            </dl>
          )}
        </div>

        <div className="relative mx-auto w-full max-w-[560px] self-end animate-pop [animation-delay:120ms]">
          <div className="relative aspect-square">
            <div className="absolute inset-[6%] rounded-full border-2 border-ink bg-primary shadow-hard-lg" />
            <div className="absolute inset-[6%] overflow-hidden rounded-full"><div className="grain absolute inset-0" /></div>
            <img src={assetUrl(portrait)} alt={theme.profile?.name || theme.siteName} className="absolute bottom-0 left-1/2 w-[96%] -translate-x-[44%] drop-shadow-[6px_6px_0_rgba(17,16,16,.18)]" />
            {stickers.slice(0, 5).map((s, i) => (
              <span key={i} className={cx("dl-sticker absolute z-10 animate-float shadow-hard-sm", STICKER[s.color] || STICKER.sun, SPOTS[i])} style={{ animationDelay: `${i * 0.7}s` }}>
                {s.icon && <Icon name={s.icon} size={13} strokeWidth={2.4} />}{s.label}
              </span>
            ))}
            <Stamp text={theme.profile?.role?.replace(/·/g, "•") || "Backend • Cloud • Software"} className="absolute -left-2 bottom-[8%] z-10 hidden sm:flex" />
          </div>
        </div>
      </div>
      <div className="relative z-10 h-[2px] bg-ink" />
    </Section>
  );
}

export function PageHero({ data }: { data: SectionData }) {
  const center = data.align === "center";
  return (
    <Section data={data} className="!pb-14 !pt-14 lg:!pb-20 lg:!pt-20" grain>
      <div className={cx("dl-container grid items-center gap-10", data.image && !center && "lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]")}>
        <div className={cx(center && "mx-auto max-w-3xl text-center")}>
          {data.eyebrow && <p className="dl-eyebrow animate-rise">{data.eyebrow}</p>}
          <Title as="h1" title={data.title} accent={data.titleAccent} className="mt-5 animate-rise [animation-delay:80ms]" />
          {data.text && <p className={cx("dl-lead mt-6 animate-rise [animation-delay:160ms]", center && "mx-auto")}>{lines(data.text)}</p>}
          <Buttons primary={[data.primaryLabel, data.primaryHref]} secondary={[data.secondaryLabel, data.secondaryHref]} className={cx("mt-8 animate-rise [animation-delay:240ms]", center && "justify-center")} />
        </div>
        {data.image && !center && (
          <div className="relative mx-auto w-full max-w-md animate-pop">
            <div className="absolute inset-[8%] rounded-full border-2 border-ink bg-sun shadow-hard" />
            <Img src={data.image} alt="" className="relative mx-auto w-[88%]" eager />
          </div>
        )}
      </div>
    </Section>
  );
}
