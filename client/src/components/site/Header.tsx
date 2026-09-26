import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useNav } from "../../hooks/useNav";
import { useTheme } from "../../theme/ThemeContext";
import { cx } from "../../lib/utils";
import type { NavItem } from "../../lib/types";
import { Arrow, Availability, Logo, SmartLink, SocialIcons } from "./ui";
import { ThemeToggle } from "./ThemeToggle";
import { Icon } from "../ui/Icon";

function useScrolled() {
  const [s, setS] = useState(false);
  useEffect(() => { const on = () => setS(window.scrollY > 12); on(); window.addEventListener("scroll", on, { passive: true }); return () => window.removeEventListener("scroll", on); }, []);
  return s;
}
const isInternal = (h: string) => h.startsWith("/") && !h.startsWith("//");

function DesktopLink({ item }: { item: NavItem }) {
  const base = "relative rounded-full px-3.5 py-2 text-[14px] font-semibold transition-colors";
  const children = item.children || [];
  if (children.length) {
    return (
      <div className="group relative">
        <button type="button" className={cx(base, "inline-flex items-center gap-1 text-muted hover:text-ink")} aria-haspopup="true">{item.label}<Icon name="chevron-down" size={14} className="transition group-hover:rotate-180" /></button>
        <div className="invisible absolute left-0 top-full z-50 pt-2 opacity-0 transition group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
          <div className="min-w-[220px] rounded-2xl border-2 border-ink bg-surface p-1.5 shadow-hard">
            {children.map((c, i) => <SmartLink key={i} href={c.href} className="block rounded-xl px-3 py-2 text-sm font-medium text-ink hover:bg-sun hover:text-[#111010]">{c.label}</SmartLink>)}
          </div>
        </div>
      </div>
    );
  }
  if (isInternal(item.href)) {
    return <NavLink to={item.href} end={item.href === "/"} className={({ isActive }) => cx(base, isActive ? "bg-ink text-paper" : "text-muted hover:text-ink")}>{item.label}</NavLink>;
  }
  return <SmartLink href={item.href} className={cx(base, "text-muted hover:text-ink")}>{item.label}</SmartLink>;
}

export function Header() {
  const { theme } = useTheme();
  const { nav } = useNav();
  const scrolled = useScrolled();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => { document.body.style.overflow = open ? "hidden" : ""; return () => { document.body.style.overflow = ""; }; }, [open]);
  const items = (nav?.header || []).filter((i) => i.isVisible !== false);
  const a = theme.announcement;
  const h = theme.header;
  return (
    <header className="sticky top-0 z-50">
      {a?.show && a.text && (
        <SmartLink href={a.href} className="group flex items-center justify-center gap-2.5 border-b-2 border-ink bg-sun px-4 py-1.5 text-center text-[13px] font-medium text-[#111010]">
          {a.label && <span className="rounded-full border-[1.5px] border-[#111010] bg-[#FFFCF6] px-2 py-px font-mono text-[10px] font-semibold uppercase tracking-wider">{a.label}</span>}
          <span className="truncate">{a.text}</span>{a.href && <Arrow />}
        </SmartLink>
      )}
      <div className={cx("border-b-2 bg-paper transition-colors", scrolled || open ? "border-ink" : "border-transparent")}>
        <nav className="dl-container flex h-[70px] items-center justify-between gap-4" aria-label="Main">
          <Link to="/" className="group flex shrink-0 items-center" aria-label={`${theme.siteName} home`}><Logo /></Link>
          <div className="hidden items-center gap-0.5 lg:flex">{items.map((i) => <DesktopLink key={i._id} item={i} />)}</div>
          <div className="hidden items-center gap-3 lg:flex">
            <ThemeToggle />
            {h?.ctaLabel && <SmartLink href={h.ctaHref} className="group dl-btn-primary !min-h-[42px]">{h.ctaLabel}<Arrow /></SmartLink>}
          </div>
          <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={open ? "Close menu" : "Open menu"}
            className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-ink bg-surface shadow-hard-sm lg:hidden">
            <Icon name={open ? "x" : "menu"} size={20} strokeWidth={2.2} />
          </button>
        </nav>
      </div>
      {/* Mobile menu */}
      <div className={cx("fixed inset-x-0 bottom-0 top-[70px] z-40 overflow-y-auto bg-paper transition-all duration-300 lg:hidden", a?.show && a.text && "top-[104px]", open ? "visible opacity-100" : "invisible opacity-0")}>
        <div className="dl-container flex min-h-full flex-col gap-8 py-8">
          <Availability className="self-start" />
          <nav className="flex flex-col" aria-label="Mobile">
            {items.flatMap((i) => (i.children?.length ? i.children.map((c, k) => ({ key: `${i._id}${k}`, label: c.label, href: c.href })) : [{ key: i._id, label: i.label, href: i.href }])).map((l, idx) => (
              <SmartLink key={l.key} href={l.href} className="group flex items-baseline justify-between border-b-2 border-ink/10 py-4 font-heading text-[2.1rem] font-extrabold leading-none tracking-[-0.04em] text-ink">
                <span>{l.label}</span><span className="font-mono text-xs font-medium text-muted">0{idx + 1}</span>
              </SmartLink>
            ))}
          </nav>
          <div className="mt-auto space-y-5">
            <div className="flex items-center justify-between"><span className="font-mono text-xs uppercase tracking-wider text-muted">Appearance</span><ThemeToggle labels /></div>
            {h?.ctaLabel && <SmartLink href={h.ctaHref} className="dl-btn-primary w-full">{h.ctaLabel}<Arrow /></SmartLink>}
            {h?.secondaryLabel && <SmartLink href={h.secondaryHref} className="dl-btn-secondary w-full">{h.secondaryLabel}</SmartLink>}
            <SocialIcons />
          </div>
        </div>
      </div>
    </header>
  );
}
