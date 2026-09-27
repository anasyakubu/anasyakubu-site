import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard, FileText, Newspaper, Briefcase, Layers, CalendarCheck, Sparkles, Inbox, Mail, BarChart3,
  Menu as MenuIcon, Image, Palette, HardDrive, UserCog, LogOut, ExternalLink, X,
} from "lucide-react";
import { useAdminAuth } from "./auth";
import { api, setToken } from "../../lib/api";
import { Logo } from "../../components/site/ui";
import { ThemeToggle } from "../../components/site/ThemeToggle";
import { cx } from "../../lib/utils";

type Item = { to: string; label: string; icon: React.ComponentType<{ size?: number; className?: string }>; end?: boolean; superadmin?: boolean; badge?: "bookings" | "messages" };
const GROUPS: { title: string; items: Item[] }[] = [
  { title: "", items: [{ to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true }, { to: "/admin/analytics", label: "Analytics", icon: BarChart3 }] },
  { title: "Inbox", items: [{ to: "/admin/bookings", label: "Bookings", icon: CalendarCheck, badge: "bookings" }, { to: "/admin/messages", label: "Messages", icon: Inbox, badge: "messages" }, { to: "/admin/subscribers", label: "Subscribers", icon: Mail }] },
  { title: "Content", items: [
    { to: "/admin/pages", label: "Pages", icon: FileText }, { to: "/admin/posts", label: "Writing", icon: Newspaper },
    { to: "/admin/projects", label: "Projects", icon: Briefcase }, { to: "/admin/services", label: "Services", icon: Layers }, { to: "/admin/covers", label: "Cover Studio", icon: Sparkles },
    { to: "/admin/media", label: "Media", icon: Image },
  ] },
  { title: "Site", items: [
    { to: "/admin/navigation", label: "Menus", icon: MenuIcon }, { to: "/admin/theme", label: "Design & Settings", icon: Palette },
    { to: "/admin/storage", label: "Storage", icon: HardDrive, superadmin: true }, { to: "/admin/users", label: "Admin users", icon: UserCog, superadmin: true },
  ] },
];

export function AdminLayout() {
  const { user, setUser } = useAdminAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [counts, setCounts] = useState<{ bookings: number; messages: number }>({ bookings: 0, messages: 0 });
  useEffect(() => { api.get("/admin/counts").then((r) => setCounts(r.data)).catch(() => {}); }, [pathname]);
  useEffect(() => setOpen(false), [pathname]);
  const logout = async () => { try { await api.post("/admin/auth/logout"); } catch { /* ignore */ } setToken(null); setUser(null); navigate("/admin/login"); };

  const Sidebar = (
    <nav className="flex h-full flex-col">
      <div className="flex h-16 items-center gap-2.5 px-5">
        <Logo size="sm" />
        <span className="rounded-full border-[1.5px] border-zinc-900 bg-sun px-1.5 py-px font-mono text-[9px] font-semibold uppercase tracking-wider text-[#111010]">CMS</span>
        <button onClick={() => setOpen(false)} className="ml-auto rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 lg:hidden" aria-label="Close menu"><X size={18} /></button>
      </div>
      <div className="flex-1 space-y-5 overflow-y-auto px-3 pb-4 pt-2">
        {GROUPS.map((g, gi) => {
          const items = g.items.filter((n) => !n.superadmin || user?.role === "superadmin");
          if (!items.length) return null;
          return (
            <div key={gi}>
              {g.title && <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-400">{g.title}</p>}
              <div className="space-y-0.5">
                {items.map((n) => (
                  <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => cx("group flex items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-medium transition", isActive ? "bg-white text-zinc-950 shadow-[0_1px_2px_rgba(0,0,0,.06),0_0_0_1px_rgba(0,0,0,.05)]" : "text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900")}>
                    {({ isActive }: { isActive: boolean }) => (<>
                      <n.icon size={16} className={isActive ? "text-primary" : "text-zinc-400 group-hover:text-zinc-600"} />{n.label}
                      {n.badge && counts[n.badge] > 0 && <span className="ml-auto rounded-full bg-primary px-1.5 py-px text-[10px] font-bold text-white">{counts[n.badge]}</span>}
                    </>)}
                  </NavLink>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      <div className="border-t border-zinc-200 p-3">
        <div className="flex items-center justify-between px-3 py-1.5"><span className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">Theme</span><ThemeToggle /></div>
        <a href="/" target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-medium text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"><ExternalLink size={16} className="text-zinc-400" />View website</a>
        <div className="mt-2 flex items-center gap-3 rounded-xl border border-zinc-200 bg-white p-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-zinc-900 bg-primary text-xs font-bold text-[#FFFCF6]">{(user?.name || "?").split(/\s+/).map((p) => p[0]).join("").slice(0, 2).toUpperCase()}</span>
          <div className="min-w-0 flex-1"><div className="truncate text-[13px] font-semibold text-zinc-900">{user?.name}</div><div className="truncate text-[11px] capitalize text-zinc-400">{user?.role}</div></div>
          <button onClick={logout} title="Log out" className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-900"><LogOut size={15} /></button>
        </div>
      </div>
    </nav>
  );
  return (
    <div className="min-h-screen bg-zinc-50 font-sans text-zinc-800">
      <aside className="fixed inset-y-0 left-0 hidden w-[248px] border-r border-zinc-200 bg-zinc-50/80 lg:block">{Sidebar}</aside>
      {open && <div className="fixed inset-0 z-40 lg:hidden"><div className="absolute inset-0 bg-zinc-950/40 backdrop-blur-sm" onClick={() => setOpen(false)} /><aside className="absolute inset-y-0 left-0 w-72 bg-zinc-50 shadow-2xl">{Sidebar}</aside></div>}
      <div className="lg:pl-[248px]">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-zinc-200 bg-white/90 px-4 backdrop-blur lg:hidden">
          <button onClick={() => setOpen(true)} aria-label="Open menu" className="rounded-lg p-1.5 hover:bg-zinc-100"><MenuIcon size={20} /></button>
          <Logo size="sm" />
        </header>
        <main className="mx-auto max-w-[1240px] p-4 sm:p-6 lg:p-10"><Outlet /></main>
      </div>
    </div>
  );
}

export function PageHeader({ title, description, actions, eyebrow }: { title: string; description?: string; actions?: React.ReactNode; eyebrow?: string }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="mb-2 inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-400"><span className="h-px w-4 bg-primary" />{eyebrow}</p>}
        <h1 className="text-[26px] font-bold tracking-tight text-zinc-950">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-sm text-zinc-500">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
