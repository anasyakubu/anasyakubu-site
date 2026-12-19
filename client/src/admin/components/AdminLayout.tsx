import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  LayoutDashboard, FileText, Newspaper, Briefcase, Layers, CalendarCheck, Sparkles, Inbox, Mail, BarChart3,
  Menu as MenuIcon, Image, Palette, HardDrive, UserCog, LogOut, ArrowUpRight, X, Search, RefreshCw, Plus, CornerDownLeft,
} from "lucide-react";
import { useAdminAuth } from "./auth";
import { api, assetUrl, setToken } from "../../lib/api";
import { ThemeToggle } from "../../components/site/ThemeToggle";
import { useTheme } from "../../theme/ThemeContext";
import { SEO } from "../../seo/config";
import { cx } from "../../lib/utils";

type Icon = React.ComponentType<{ size?: number; className?: string; strokeWidth?: number }>;
type Item = { to: string; label: string; icon: Icon; end?: boolean; superadmin?: boolean; badge?: "bookings" | "messages"; keywords?: string };
const GROUPS: { title: string; items: Item[] }[] = [
  { title: "Overview", items: [
    { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true, keywords: "home" },
    { to: "/admin/analytics", label: "Analytics", icon: BarChart3, keywords: "visitors traffic stats" },
  ] },
  { title: "Inbox", items: [
    { to: "/admin/bookings", label: "Bookings", icon: CalendarCheck, badge: "bookings", keywords: "calls meetings calendar" },
    { to: "/admin/messages", label: "Messages", icon: Inbox, badge: "messages", keywords: "contact form email" },
    { to: "/admin/subscribers", label: "Subscribers", icon: Mail, keywords: "newsletter" },
  ] },
  { title: "Content", items: [
    { to: "/admin/pages", label: "Pages", icon: FileText, keywords: "sections builder seo" },
    { to: "/admin/posts", label: "Writing", icon: Newspaper, keywords: "blog posts articles" },
    { to: "/admin/projects", label: "Projects", icon: Briefcase, keywords: "work case studies portfolio" },
    { to: "/admin/services", label: "Services", icon: Layers },
    { to: "/admin/covers", label: "Cover studio", icon: Sparkles, keywords: "images thumbnails" },
    { to: "/admin/media", label: "Media", icon: Image, keywords: "uploads images files" },
  ] },
  { title: "Site", items: [
    { to: "/admin/navigation", label: "Menus", icon: MenuIcon, keywords: "navigation header footer links" },
    { to: "/admin/theme", label: "Design & settings", icon: Palette, keywords: "colours fonts seo social profile" },
    { to: "/admin/storage", label: "Storage", icon: HardDrive, superadmin: true, keywords: "s3 cloudinary uploads" },
    { to: "/admin/users", label: "Admin users", icon: UserCog, superadmin: true, keywords: "team accounts password" },
  ] },
];
const ACTIONS: Item[] = [
  { to: "/admin/posts/new", label: "Write a new post", icon: Plus, keywords: "create article blog" },
  { to: "/admin/projects/new", label: "Add a project", icon: Plus, keywords: "create case study work" },
  { to: "/admin/services/new", label: "Add a service", icon: Plus, keywords: "create offer" },
];

const host = (() => { try { return new URL(SEO.siteUrl).host; } catch { return SEO.siteUrl; } })();
const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

export function AdminLayout() {
  const { user, setUser } = useAdminAuth();
  const { theme } = useTheme();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [palette, setPalette] = useState(false);
  const [counts, setCounts] = useState<{ bookings: number; messages: number }>({ bookings: 0, messages: 0 });
  const [rebuild, setRebuild] = useState<{ configured: boolean; busy?: boolean } | null>(null);

  useEffect(() => { api.get("/admin/counts").then((r) => setCounts(r.data)).catch(() => {}); }, [pathname]);
  useEffect(() => { api.get("/admin/site/rebuild").then((r) => setRebuild(r.data)).catch(() => setRebuild(null)); }, []);
  const [seenPath, setSeenPath] = useState(pathname);
  if (seenPath !== pathname) { setSeenPath(pathname); setOpen(false); } // close the mobile menu after navigating
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setPalette((v) => !v); } };
    window.addEventListener("keydown", onKey); return () => window.removeEventListener("keydown", onKey);
  }, []);

  const logout = async () => { try { await api.post("/admin/auth/logout"); } catch { /* ignore */ } setToken(null); setUser(null); navigate("/admin/login"); };
  const runRebuild = async () => {
    setRebuild((r) => r && { ...r, busy: true });
    try { const r = await api.post("/admin/site/rebuild"); toast.success(r.data.failed ? "Rebuild started on some hosts — check your deploy hooks" : "Rebuild started. The live site updates in a minute or two."); }
    catch { toast.error("Couldn't start the rebuild. Check SITE_REBUILD_HOOK_URLS on the server."); }
    finally { setRebuild((r) => r && { ...r, busy: false }); }
  };

  const groups = GROUPS.map((g) => ({ ...g, items: g.items.filter((n) => !n.superadmin || user?.role === "superadmin") })).filter((g) => g.items.length);
  const initials = (user?.name || "?").split(/\s+/).map((p) => p[0]).join("").slice(0, 2).toUpperCase();

  const Sidebar = (
    <nav className="flex h-full flex-col" aria-label="Admin">
      <div className="flex items-center gap-3 px-4 pb-3 pt-4">
        <img src={assetUrl(theme.mark)} alt="" className="h-9 w-9 shrink-0 rounded-full bg-primary object-cover" />
        <div className="min-w-0 leading-tight">
          <p className="truncate font-heading text-[15px] tracking-[-.02em] text-ink">{theme.siteName}</p>
          <p className="text-[12px] text-muted">Studio</p>
        </div>
        <button onClick={() => setOpen(false)} className="ml-auto rounded-full p-1.5 text-muted hover:bg-ink/5 hover:text-ink lg:hidden" aria-label="Close menu"><X size={18} /></button>
      </div>

      <button onClick={() => setPalette(true)} className="mx-3 mb-2 flex items-center gap-2 rounded-full bg-sunken/70 px-3 py-2 text-[13px] text-muted transition hover:bg-sunken hover:text-ink">
        <Search size={14} />Jump to…<kbd className="ml-auto rounded-md bg-surface px-1.5 py-px font-sans text-[11px] text-muted shadow-inset">{isMac ? "⌘" : "Ctrl"} K</kbd>
      </button>

      <div className="flex-1 space-y-4 overflow-y-auto px-3 pb-3 pt-2">
        {groups.map((g) => (
          <div key={g.title}>
            <p className="mb-1 px-3 text-[12px] text-muted">{g.title}</p>
            <div className="space-y-px">
              {g.items.map((n) => (
                <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => cx(
                  "group relative flex items-center gap-3 rounded-full px-3 py-[7px] text-[13.5px] transition",
                  isActive ? "bg-ink text-paper" : "text-ink/75 hover:bg-ink/[.05] hover:text-ink",
                )}>
                  {({ isActive }: { isActive: boolean }) => (<>
                    <n.icon size={16} strokeWidth={isActive ? 2.2 : 1.8} className={isActive ? "text-paper" : "text-muted group-hover:text-ink"} />{n.label}
                    {n.badge && counts[n.badge] > 0 && <span className={cx("ml-auto min-w-[20px] rounded-full px-1.5 text-center text-[11px] font-semibold leading-5 tabular-nums", isActive ? "bg-paper text-ink" : "bg-accent text-white")}>{counts[n.badge]}</span>}
                  </>)}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* The live site: where it is, and a way to publish changes to the prerendered pages. */}
      <div className="mx-3 mb-3 overflow-hidden rounded-2xl bg-primary text-white">
        <div className="relative p-3.5">
          <div className="pointer-events-none absolute inset-0 opacity-60" style={{ backgroundImage: "radial-gradient(rgb(255 255 255 / .16) 1.2px, transparent 1.4px)", backgroundSize: "14px 14px" }} />
          <div className="relative flex items-center gap-2 text-[12px] text-white/75"><span className="h-1.5 w-1.5 rounded-full bg-[#7EE2A8]" />Live site</div>
          <a href={SEO.siteUrl} target="_blank" rel="noreferrer" className="relative mt-1 flex items-center gap-1 truncate font-heading text-[15px] tracking-[-.02em] hover:underline">{host}<ArrowUpRight size={14} className="shrink-0" /></a>
          {rebuild?.configured && (
            <button onClick={runRebuild} disabled={rebuild.busy} className="relative mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-white/15 py-1.5 text-[12.5px] font-medium transition hover:bg-white/25 disabled:opacity-60">
              <RefreshCw size={13} className={rebuild.busy ? "animate-spin" : ""} />{rebuild.busy ? "Starting…" : "Rebuild site"}
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between px-4 pb-2"><span className="text-[12px] text-muted">Appearance</span><ThemeToggle /></div>
      <div className="flex items-center gap-2.5 border-t border-ink/[.07] px-4 py-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sun text-[11px] font-semibold text-black">{initials}</span>
        <div className="min-w-0 flex-1 leading-tight"><div className="truncate text-[13px] font-medium text-ink">{user?.name}</div><div className="truncate text-[11.5px] capitalize text-muted">{user?.role}</div></div>
        <button onClick={logout} title="Sign out" aria-label="Sign out" className="rounded-full p-2 text-muted hover:bg-ink/5 hover:text-ink"><LogOut size={15} /></button>
      </div>
    </nav>
  );

  return (
    <div className="min-h-screen bg-paper font-sans text-ink">
      <aside className="fixed inset-y-3 left-3 z-30 hidden w-[248px] rounded-[22px] bg-surface shadow-card lg:block">{Sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 animate-fade bg-black/40 backdrop-blur-[2px]" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-2 left-2 w-[280px] animate-pop rounded-[22px] bg-surface shadow-lift">{Sidebar}</aside>
        </div>
      )}
      <div className="lg:pl-[260px]">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 bg-paper/85 px-3 backdrop-blur-md lg:hidden">
          <button onClick={() => setOpen(true)} aria-label="Open menu" className="rounded-full p-2 hover:bg-ink/5"><MenuIcon size={20} /></button>
          <span className="font-heading text-[15px] tracking-[-.02em]">{theme.siteName} <span className="text-muted">Studio</span></span>
          <button onClick={() => setPalette(true)} aria-label="Search the admin" className="ml-auto rounded-full p-2 hover:bg-ink/5"><Search size={18} /></button>
        </header>
        <main className="mx-auto max-w-[1240px] p-4 sm:p-6 lg:p-10"><Outlet /></main>
      </div>
      {palette && <CommandMenu onClose={() => setPalette(false)} items={[...groups.flatMap((g) => g.items.map((i) => ({ ...i, group: g.title }))), ...ACTIONS.map((a) => ({ ...a, group: "Create" }))]} />}
    </div>
  );
}

/** ⌘K / Ctrl K: jump to any admin screen or start something new. */
function CommandMenu({ items, onClose }: { items: (Item & { group: string })[]; onClose: () => void }) {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [i, setI] = useState(0);
  const list = useRef<HTMLUListElement>(null);
  const results = useMemo(() => {
    const t = q.trim().toLowerCase();
    return t ? items.filter((x) => `${x.label} ${x.keywords || ""} ${x.group}`.toLowerCase().includes(t)) : items;
  }, [q, items]);
  useEffect(() => { list.current?.querySelector<HTMLElement>(`[data-i="${i}"]`)?.scrollIntoView({ block: "nearest" }); }, [i]);
  useEffect(() => { document.body.style.overflow = "hidden"; return () => { document.body.style.overflow = ""; }; }, []);
  const go = (x?: Item) => { if (!x) return; onClose(); navigate(x.to); };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") onClose();
    else if (e.key === "ArrowDown") { e.preventDefault(); setI((v) => Math.min(results.length - 1, v + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setI((v) => Math.max(0, v - 1)); }
    else if (e.key === "Enter") { e.preventDefault(); go(results[i]); }
  };
  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-start justify-center bg-black/35 p-4 pt-[12vh] backdrop-blur-[2px]" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-label="Jump to" className="w-full max-w-[560px] animate-pop overflow-hidden rounded-[22px] bg-surface shadow-lift" onKeyDown={onKey}>
        <div className="flex items-center gap-3 border-b border-ink/[.07] px-5">
          <Search size={17} className="text-muted" />
          <input autoFocus value={q} onChange={(e) => { setQ(e.target.value); setI(0); }} placeholder="Jump to a screen or create something…" className="h-14 flex-1 bg-transparent text-[15px] text-ink placeholder:text-muted focus:outline-none" aria-controls="cmd-list" aria-activedescendant={results[i] ? `cmd-${i}` : undefined} />
          <kbd className="rounded-md bg-sunken px-1.5 py-px text-[11px] text-muted">Esc</kbd>
        </div>
        <ul ref={list} id="cmd-list" role="listbox" className="max-h-[52vh] overflow-y-auto p-2">
          {results.map((x, n) => {
            const head = n === 0 || results[n - 1].group !== x.group ? x.group : null;
            return (
              <li key={x.to + x.label} role="presentation">
                {head && <p className="px-3 pb-1 pt-3 text-[12px] text-muted">{head}</p>}
                <button id={`cmd-${n}`} data-i={n} role="option" aria-selected={n === i} onMouseEnter={() => setI(n)} onClick={() => go(x)}
                  className={cx("flex w-full items-center gap-3 rounded-full px-3 py-2 text-left text-[14px]", n === i ? "bg-ink text-paper" : "text-ink")}>
                  <x.icon size={16} className={n === i ? "text-paper" : "text-muted"} />{x.label}
                  {n === i && <CornerDownLeft size={14} className="ml-auto opacity-60" />}
                </button>
              </li>
            );
          })}
          {!results.length && <li className="px-4 py-10 text-center text-sm text-muted">Nothing matches “{q}”.</li>}
        </ul>
      </div>
    </div>,
    document.body,
  );
}

export function PageHeader({ title, description, actions, eyebrow }: { title: string; description?: string; actions?: React.ReactNode; eyebrow?: string }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        {eyebrow && <p className="dl-tag dl-tag-dot mb-4">{eyebrow}</p>}
        <h1 className="font-heading text-[2.1rem] leading-[1] tracking-[-.045em] text-ink sm:text-[2.6rem]">{title}</h1>
        {description && <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
