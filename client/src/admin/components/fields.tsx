import type { ReactNode } from "react";
import { cx } from "../../lib/utils";

export const inputCls = "w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 shadow-[0_1px_0_rgba(0,0,0,.02)] transition focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10 disabled:bg-zinc-50 disabled:text-zinc-400";

export function Field({ label, children, hint, className }: { label: string; children: ReactNode; hint?: string; className?: string }) {
  return (
    <label className={cx("block", className)}>
      <span className="mb-1.5 block text-xs font-semibold text-zinc-600">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-xs leading-relaxed text-zinc-400">{hint}</span>}
    </label>
  );
}

export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) { return <input {...props} className={cx(inputCls, props.className)} />; }
export function TextArea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) { return <textarea {...props} className={cx(inputCls, props.className)} />; }
export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) { return <select {...props} className={cx(inputCls, props.className)} />; }

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="inline-flex items-center gap-2.5 rounded-lg text-left focus:outline-none focus-visible:ring-4 focus-visible:ring-primary/20">
      <span className={cx("h-5 w-9 shrink-0 rounded-full p-0.5 transition-colors", checked ? "bg-zinc-950" : "bg-zinc-200")}>
        <span className={cx("block h-4 w-4 rounded-full bg-white shadow-sm transition-transform", checked && "translate-x-4")} />
      </span>
      {label && <span className="text-sm text-zinc-700">{label}</span>}
    </button>
  );
}

export function Btn({ variant = "primary", className, type = "button", ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "danger" | "subtle" | "brand" }) {
  const styles = {
    primary: "bg-zinc-950 text-white hover:bg-zinc-800 shadow-sm",
    brand: "bg-primary text-white hover:bg-primary-dark shadow-sm",
    ghost: "border border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400 hover:text-zinc-950",
    subtle: "bg-zinc-100 text-zinc-700 hover:bg-zinc-200",
    danger: "bg-red-600 text-white hover:bg-red-700",
  }[variant];
  return <button type={type} {...props} className={cx("inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-[13px] font-semibold transition-all active:scale-[.98] disabled:pointer-events-none disabled:opacity-50 focus:outline-none focus-visible:ring-4 focus-visible:ring-primary/20", styles, className)} />;
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx("rounded-xl border border-zinc-200 bg-white shadow-[0_1px_2px_rgba(0,0,0,.03)]", className)}>{children}</div>;
}

export function Badge({ children, tone = "slate" }: { children: ReactNode; tone?: "slate" | "green" | "amber" | "red" | "primary" | "violet" }) {
  const t = { slate: "bg-zinc-100 text-zinc-600 ring-zinc-200", green: "bg-emerald-50 text-emerald-700 ring-emerald-200", amber: "bg-amber-50 text-amber-700 ring-amber-200", red: "bg-red-50 text-red-700 ring-red-200", primary: "bg-primary/10 text-primary ring-primary/20", violet: "bg-violet-50 text-violet-700 ring-violet-200" }[tone];
  return <span className={cx("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset", t)}>{children}</span>;
}

export function Empty({ icon, title, text, action }: { icon?: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-14 text-center">
      {icon && <span className="mb-2 flex h-12 w-12 items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50 text-zinc-400">{icon}</span>}
      <p className="font-semibold text-zinc-900">{title}</p>
      {text && <p className="max-w-sm text-sm text-zinc-500">{text}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

/** A number tile used on the dashboard and analytics pages. */
export function Stat({ label, value, sub, icon, trend }: { label: string; value: ReactNode; sub?: ReactNode; icon?: ReactNode; trend?: number | null }) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between text-zinc-400"><span className="text-xs font-medium text-zinc-500">{label}</span>{icon}</div>
      <div className="mt-3 flex items-end gap-2">
        <span className="text-[28px] font-bold leading-none tracking-tight text-zinc-950">{value}</span>
        {trend != null && Number.isFinite(trend) && <span className={cx("mb-0.5 rounded-full px-1.5 py-0.5 text-[11px] font-semibold", trend >= 0 ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600")}>{trend >= 0 ? "↑" : "↓"} {Math.abs(Math.round(trend))}%</span>}
      </div>
      {sub && <div className="mt-2 text-xs text-zinc-400">{sub}</div>}
    </Card>
  );
}
