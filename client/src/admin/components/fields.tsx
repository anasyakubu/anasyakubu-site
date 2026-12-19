import type { ReactNode } from "react";
import { cx } from "../../lib/utils";

/*
 * The CMS shares the public site's materials: studio-grey paper, white surfaces with soft
 * layered shadows, black type, and the portrait's green as the only accent. Controls are
 * pill-shaped like the site's buttons; fields are sunken wells that lift to white on focus.
 */

export const inputCls =
  "w-full rounded-xl border border-transparent bg-sunken/70 px-3.5 py-2.5 text-[14px] text-ink placeholder:text-muted/70 transition " +
  "hover:bg-sunken focus:border-ink/15 focus:bg-surface focus:outline-none focus:ring-4 focus:ring-accent/10 " +
  "disabled:cursor-not-allowed disabled:opacity-60";

export function Field({ label, children, hint, className }: { label: string; children: ReactNode; hint?: ReactNode; className?: string }) {
  return (
    <label className={cx("block", className)}>
      <span className="mb-1.5 block text-[13px] font-medium text-ink">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-xs leading-relaxed text-muted">{hint}</span>}
    </label>
  );
}

export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) { return <input {...props} className={cx(inputCls, props.className)} />; }
export function TextArea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) { return <textarea {...props} className={cx(inputCls, "leading-relaxed", props.className)} />; }
export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) { return <select {...props} className={cx(inputCls, "cursor-pointer pr-9", props.className)} />; }

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="group inline-flex items-center gap-2.5 rounded-full text-left">
      <span className={cx("h-[22px] w-[38px] shrink-0 rounded-full p-[3px] transition-colors duration-200", checked ? "bg-accent" : "bg-ink/15 group-hover:bg-ink/25")}>
        <span className={cx("block h-4 w-4 rounded-full bg-surface shadow-[0_1px_2px_rgb(0_0_0/.25)] transition-transform duration-200 ease-out", checked && "translate-x-4")} />
      </span>
      {label && <span className="text-sm text-ink">{label}</span>}
    </button>
  );
}

type BtnVariant = "primary" | "ghost" | "danger" | "subtle" | "brand";
export function Btn({ variant = "primary", size = "md", className, type = "button", ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: "sm" | "md" }) {
  const styles: Record<BtnVariant, string> = {
    primary: "bg-ink text-paper hover:bg-ink/85",
    brand: "bg-accent text-white hover:brightness-110",
    ghost: "bg-surface text-ink shadow-inset hover:shadow-[inset_0_0_0_1px_rgb(var(--ink)/.25)]",
    subtle: "bg-ink/[.06] text-ink hover:bg-ink/10",
    danger: "bg-[#C8352E] text-white hover:bg-[#B02C26]",
  };
  return (
    <button type={type} {...props} className={cx(
      "inline-flex select-none items-center justify-center gap-1.5 whitespace-nowrap rounded-full font-medium transition duration-150 active:scale-[.97] disabled:pointer-events-none disabled:opacity-45",
      size === "sm" ? "h-8 px-3 text-[12.5px]" : "h-10 px-4 text-[13.5px]",
      styles[variant], className,
    )} />
  );
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx("rounded-[20px] bg-surface shadow-card", className)}>{children}</div>;
}

/** A card with a titled header row (title left, optional action right). */
export function Panel({ title, action, children, className, bodyClassName }: { title: ReactNode; action?: ReactNode; children: ReactNode; className?: string; bodyClassName?: string }) {
  return (
    <Card className={className}>
      <div className="flex items-center justify-between gap-3 px-5 pb-1 pt-4"><h2 className="font-heading text-[17px] tracking-[-.02em] text-ink">{title}</h2>{action}</div>
      <div className={cx("p-5 pt-3", bodyClassName)}>{children}</div>
    </Card>
  );
}

export function Badge({ children, tone = "slate" }: { children: ReactNode; tone?: "slate" | "green" | "amber" | "red" | "primary" | "violet" }) {
  const t = {
    slate: "bg-ink/[.06] text-ink/70",
    green: "bg-accent/10 text-accent",
    primary: "bg-accent/10 text-accent",
    amber: "bg-sun/20 text-[#8A5A00] dark:text-sun",
    red: "bg-[#C8352E]/10 text-[#B02C26] dark:text-[#FF8A80]",
    violet: "bg-rose/10 text-wine dark:text-rose",
  }[tone];
  return <span className={cx("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11.5px] font-medium", t)}>{typeof children === "string" ? children.charAt(0).toUpperCase() + children.slice(1) : children}</span>;
}

export function Empty({ icon, title, text, action }: { icon?: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-14 text-center">
      {icon && <span className="mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-sunken text-muted">{icon}</span>}
      <p className="font-heading text-lg tracking-[-.02em] text-ink">{title}</p>
      {text && <p className="max-w-sm text-sm text-muted">{text}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

/** A number tile used on the dashboard and analytics pages. */
export function Stat({ label, value, sub, icon, trend }: { label: string; value: ReactNode; sub?: ReactNode; icon?: ReactNode; trend?: number | null }) {
  return (
    <Card className="flex flex-col p-5">
      <div className="flex items-center justify-between gap-2"><span className="text-[13px] text-muted">{label}</span>{icon && <span className="text-muted/70">{icon}</span>}</div>
      <div className="mt-5 flex items-end gap-2">
        <span className="font-heading text-[40px] leading-[.9] tracking-[-.045em] text-ink tabular-nums">{value}</span>
        {trend != null && Number.isFinite(trend) && <span className={cx("mb-1 rounded-full px-1.5 py-0.5 text-[11px] font-medium", trend >= 0 ? "bg-accent/10 text-accent" : "bg-[#C8352E]/10 text-[#B02C26]")}>{trend >= 0 ? "+" : "−"}{Math.abs(Math.round(trend))}%</span>}
      </div>
      {sub && <div className="mt-3 text-xs text-muted">{sub}</div>}
    </Card>
  );
}
