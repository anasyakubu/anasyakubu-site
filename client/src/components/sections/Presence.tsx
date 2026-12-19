import { useMemo, useState } from "react";
import { cx } from "../../lib/utils";
import { WORLD, landCells, project } from "../../lib/worldMask";
import { Section, SectionHead, usePointer, type SectionData } from "../site/ui";
import { CountUp } from "./Blocks";

interface Pin { label: string; text?: string; lat: number; lng: number; home?: boolean }

/** A dotted world map laid back in perspective, with pins you can open. */
export function Presence({ data }: { data: SectionData }) {
  const pins: Pin[] = (data.pins || []).filter((p: Pin) => Number.isFinite(Number(p.lat)) && Number.isFinite(Number(p.lng)));
  const stats: { value: string; label: string }[] = data.stats || [];
  const cells = useMemo(landCells, []);
  const [open, setOpen] = useState<number>(Math.max(0, pins.findIndex((p) => p.home)));
  const [stage, pt] = usePointer<HTMLDivElement>(1);
  const home = pins.find((p) => p.home) || pins[0];
  const at = (p: Pin) => project(Number(p.lng), Number(p.lat));
  const W = WORLD.W, H = WORLD.H;
  return (
    <Section data={data} className="overflow-x-clip">
      <div className="dl-container">
        <SectionHead eyebrow={data.eyebrow} title={data.title} accent={data.titleAccent} intro={data.intro} align="center" />
        {stats.length > 0 && (
          <dl className="dl-reveal mx-auto mb-6 grid max-w-5xl grid-cols-2 gap-8 text-center sm:grid-cols-4">
            {stats.map((s, i) => (
              <div key={i}>
                <dd className="font-heading text-[2.6rem] font-medium leading-none tracking-[-0.05em] sm:text-[3.2rem]"><CountUp value={s.value} /></dd>
                <span aria-hidden className="mx-auto mt-3 block h-[3px] w-6 rounded-full bg-accent" />
                <dt className="mt-3 text-[13px] text-muted">{s.label}</dt>
              </div>
            ))}
          </dl>
        )}
        <div ref={stage} className="dl-reveal relative mx-auto max-w-6xl" style={{ perspective: "1600px" }}>
          <div className="relative transition-transform duration-300 ease-out" style={{ transformStyle: "preserve-3d", transform: `rotateX(${24 + pt.y * 4}deg) rotateZ(${pt.x * -1.5}deg)`, transformOrigin: "50% 80%" }}>
            <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`World map${pins.length ? ` with ${pins.map((p) => p.label).join(", ")}` : ""}`}>
              {cells.map(([x, y]) => <circle key={`${x}-${y}`} cx={x + 0.5} cy={y + 0.5} r={0.3} className="fill-ink/20" />)}
              {home && pins.filter((p) => p !== home).map((p, i) => {
                const [x1, y1] = at(home), [x2, y2] = at(p), mx = (x1 + x2) / 2, my = Math.min(y1, y2) - Math.abs(x2 - x1) * 0.25 - 4;
                return <path key={i} d={`M${x1},${y1} Q${mx},${my} ${x2},${y2}`} fill="none" className="stroke-accent" strokeWidth={0.25} strokeDasharray="0.8 0.8"><animate attributeName="stroke-dashoffset" from="8" to="0" dur="3s" repeatCount="indefinite" /></path>;
              })}
              {pins.map((p, i) => {
                const [x, y] = at(p);
                return (
                  <g key={i} transform={`translate(${x} ${y})`}>
                    <circle r={1.6} className="fill-accent/20"><animate attributeName="r" values="0.8;3;0.8" dur="2.6s" begin={`${i * 0.4}s`} repeatCount="indefinite" /><animate attributeName="opacity" values="1;0;1" dur="2.6s" begin={`${i * 0.4}s`} repeatCount="indefinite" /></circle>
                    <circle r={p.home ? 0.9 : 0.7} className="fill-accent" />
                  </g>
                );
              })}
            </svg>
            {/* Pins as buttons at the same spots; each card stands up out of the tilted map so it stays readable */}
            {pins.map((p, i) => {
              const [x, y] = at(p);
              return (
                <div key={i} className="absolute" style={{ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%`, transformStyle: "preserve-3d" }}>
                  <button type="button" onClick={() => setOpen(i)} aria-expanded={open === i} aria-label={p.label} className="absolute -left-4 -top-4 h-8 w-8 rounded-full" />
                  <div className="absolute bottom-0 left-0" style={{ transform: `rotateX(${-(24 + pt.y * 4)}deg)`, transformOrigin: "bottom left" }}>
                    <div className={cx("relative mb-6 w-56 origin-bottom-left transition-[opacity,transform] duration-500 ease-out sm:w-60", open === i ? "scale-100 opacity-100" : "pointer-events-none scale-90 opacity-0")}>
                      <span aria-hidden className="absolute -bottom-6 left-0 h-6 w-px bg-accent" />
                      <div className="dl-glass rounded-[16px] p-4 text-left">
                        <p className="font-heading text-[1.05rem] font-medium tracking-[-0.02em]">{p.label}</p>
                        {p.text && <p className="mt-1 text-[13px] leading-snug text-muted">{p.text}</p>}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-paper to-transparent" />
        </div>
      </div>
    </Section>
  );
}
