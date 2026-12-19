import { useCallback, useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useNav } from "../../hooks/useNav";
import { useTheme } from "../../theme/ThemeContext";
import { cx } from "../../lib/utils";
import type { NavItem } from "../../lib/types";
import { Arrow, Availability, Chip, Logo, SmartLink, SocialIcons } from "./ui";
import { ThemeToggle } from "./ThemeToggle";
import { CommandPalette, useCommandKey } from "./CommandPalette";
import { Icon } from "../ui/Icon";

/** Header hides while you scroll down through content and comes back when you scroll up. */
function useHeaderState() {
  const [s, setS] = useState({ top: true, hidden: false });
  useEffect(() => {
    let last = window.scrollY;
    const on = () => {
      const y = window.scrollY;
      setS((prev) => ({ top: y < 24, hidden: y <= 320 ? false : y > last + 4 ? true : y < last - 4 ? false : prev.hidden }));
      last = y;
    };
    on(); window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return s;
}
const isInternal = (h: string) => h.startsWith("/") && !h.startsWith("//");

function DesktopLink({ item }: { item: NavItem }) {
  const base = "relative rounded-full px-3.5 py-2 text-[14px] font-medium transition-colors";
  const children = item.children || [];
  if (children.length) {
    return (
      <div className="group relative">
        <button type="button" className={cx(base, "inline-flex items-center gap-1 text-ink/70 hover:text-ink")} aria-haspopup="true">{item.label}<Icon name="chevron-down" size={14} className="transition group-hover:rotate-180" /></button>
        <div className="invisible absolute left-1/2 top-full z-50 -translate-x-1/2 pt-3 opacity-0 transition group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
          <div className="dl-glass min-w-[220px] rounded-[20px] p-1.5">
            {children.map((c, i) => <SmartLink key={i} href={c.href} className="block rounded-[14px] px-3 py-2 text-sm font-medium text-ink hover:bg-ink/5">{c.label}</SmartLink>)}
          </div>
        </div>
      </div>
    );
  }
  if (isInternal(item.href)) {
    return <NavLink to={item.href} end={item.href === "/"} className={({ isActive }) => cx(base, isActive ? "bg-ink text-paper" : "text-ink/70 hover:text-ink")}>{item.label}</NavLink>;
  }
  return <SmartLink href={item.href} className={cx(base, "text-ink/70 hover:text-ink")}>{item.label}</SmartLink>;
}

export function Header() {
  const { theme } = useTheme();
  const { nav } = useNav();
  const { top, hidden } = useHeaderState();
  const [open, setOpen] = useState(false);
  const [cmd, setCmd] = useState(false);
  const { pathname } = useLocation();
  const openCmd = useCallback(() => setCmd(true), []);
  useCommandKey(openCmd);
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => { document.body.style.overflow = open ? "hidden" : ""; return () => { document.body.style.overflow = ""; }; }, [open]);
  const items = (nav?.header || []).filter((i) => i.isVisible !== false);
  const a = theme.announcement;
  const h = theme.header;
  const [mac, setMac] = useState(false);
  useEffect(() => setMac(/Mac|iPhone|iPad/.test(navigator.platform)), []);
  const flat = items.flatMap((i) => (i.children?.length ? i.children.map((c, k) => ({ key: `${i._id}${k}`, label: c.label, href: c.href })) : [{ key: i._id, label: i.label, href: i.href }]));

  return (
    <>
      <header className={cx("fixed inset-x-0 top-0 z-50 transition-transform duration-500 ease-out", hidden && !open && "-translate-y-[120%]")}>
        <nav className="dl-container flex items-center justify-between gap-3 pt-3 sm:pt-4" aria-label="Main">
          <Link to="/" className={cx("group flex h-12 shrink-0 items-center rounded-full pl-2 pr-4 transition", top && !open ? "bg-transparent" : "dl-glass")} aria-label={`${theme.siteName} home`}><Logo /></Link>

          <div className={cx("hidden items-center gap-0.5 rounded-full p-1 transition lg:flex", top ? "bg-surface/60 shadow-inset backdrop-blur" : "dl-glass")}>
            {items.map((i) => <DesktopLink key={i._id} item={i} />)}
          </div>

          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setCmd(true)} aria-label="Search the site"
              className={cx("hidden h-12 items-center gap-2 rounded-full pl-4 pr-2 text-[14px] text-ink/60 transition hover:text-ink sm:flex", top ? "bg-surface/60 shadow-inset backdrop-blur" : "dl-glass")}>
              <Icon name="search" size={16} strokeWidth={2} />Search
              <kbd className="rounded-full bg-sunken px-2 py-0.5 font-mono text-[11px] text-ink/60">{mac ? "⌘K" : "Ctrl K"}</kbd>
            </button>
            {h?.ctaLabel && <SmartLink href={h.ctaHref} className="group dl-btn-primary hidden !min-h-[48px] lg:inline-flex">{h.ctaLabel}<Chip /></SmartLink>}
            <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={open ? "Close menu" : "Open menu"}
              className={cx("flex h-12 w-12 items-center justify-center rounded-full transition lg:hidden", open ? "bg-ink text-paper" : "dl-glass")}>
              <Icon name={open ? "x" : "menu"} size={19} strokeWidth={2} />
            </button>
          </div>
        </nav>
        {a?.show && a.text && (
          <div className={cx("dl-container hidden justify-center pt-3 transition-all duration-500 md:flex", top ? "opacity-100" : "pointer-events-none -translate-y-2 opacity-0")}>
            <SmartLink href={a.href} className="group inline-flex items-center gap-2.5 rounded-full bg-surface/70 py-1 pl-1 pr-3.5 text-[13px] text-ink/75 shadow-inset backdrop-blur transition hover:text-ink">
              {a.label && <span className="rounded-full bg-ink px-2.5 py-0.5 text-[12px] font-medium text-paper">{a.label}</span>}
              <span className="truncate">{a.text}</span>{a.href && <Arrow size={12} className="transition group-hover:rotate-45" />}
            </SmartLink>
          </div>
        )}
      </header>

      {/* Mobile menu */}
      <div className={cx("fixed inset-0 z-40 overflow-y-auto bg-paper transition-[opacity,visibility] duration-500 lg:hidden", open ? "visible opacity-100" : "invisible opacity-0")}>
        <div className="dl-container flex min-h-full flex-col gap-10 pb-10 pt-28">
          <Availability className="self-start" />
          <nav className="flex flex-col" aria-label="Mobile">
            {flat.map((l, idx) => (
              <SmartLink key={l.key} href={l.href} style={{ transitionDelay: open ? `${80 + idx * 50}ms` : "0ms" }}
                className={cx("flex items-center justify-between border-b border-ink/10 py-4 font-heading text-[2.4rem] font-medium leading-none tracking-[-0.045em] text-ink transition-[transform,opacity] duration-700 ease-out", open ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0")}>
                <span>{l.label}</span><Arrow size={18} className="text-muted" />
              </SmartLink>
            ))}
          </nav>
          <div className="mt-auto space-y-5">
            <button type="button" onClick={() => { setOpen(false); setCmd(true); }} className="dl-btn-secondary w-full !justify-start"><Icon name="search" size={16} />Search projects, posts and pages</button>
            <div className="flex items-center justify-between"><span className="text-sm text-muted">Appearance</span><ThemeToggle labels /></div>
            {h?.ctaLabel && <SmartLink href={h.ctaHref} className="group dl-btn-primary w-full !justify-between !pl-6">{h.ctaLabel}<Chip /></SmartLink>}
            {h?.secondaryLabel && <SmartLink href={h.secondaryHref} className="dl-btn-secondary w-full">{h.secondaryLabel}</SmartLink>}
            <SocialIcons />
          </div>
        </div>
      </div>

      <CommandPalette open={cmd} onClose={() => setCmd(false)} />
    </>
  );
}
