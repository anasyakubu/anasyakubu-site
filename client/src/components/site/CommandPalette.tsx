import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useList, usePosts } from "../../content/collections";
import { useNav } from "../../hooks/useNav";
import { useMode } from "../../lib/mode";
import { cx } from "../../lib/utils";
import { useTheme } from "../../theme/ThemeContext";
import { Icon } from "../ui/Icon";

interface Item { id: string; group: string; label: string; hint?: string; icon: string; run: () => void }

/** ⌘K / Ctrl K, or "/" when not typing, opens the palette. */
export function useCommandKey(open: () => void) {
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const typing = /input|textarea|select/i.test((e.target as HTMLElement)?.tagName || "") || (e.target as HTMLElement)?.isContentEditable;
      if ((e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) { e.preventDefault(); open(); }
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [open]);
}

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [open]);
  if (!open) return null;
  return <Palette onClose={onClose} />;
}

function Palette({ onClose }: { onClose: () => void }) {
  const go = useNavigate();
  const { nav } = useNav();
  const { theme } = useTheme();
  const { setMode, resolved } = useMode();
  const projects = useList("projects");
  const services = useList("services");
  const posts = usePosts({ limit: 40 });
  const [q, setQ] = useState("");
  const [i, setI] = useState(0);
  const [copied, setCopied] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const email = theme.contactInfo?.email || theme.profile?.email;

  const all = useMemo<Item[]>(() => {
    const to = (href: string) => () => { onClose(); if (/^https?:/.test(href)) window.open(href, "_blank", "noreferrer"); else go(href); };
    const seen = new Set<string>();
    const pages = [...(nav?.header || []), ...(nav?.footerUseful || []), ...(nav?.footerResources || [])]
      .flatMap((n) => (n.children?.length ? n.children : [n]))
      .filter((n) => n.href && !seen.has(n.href) && seen.add(n.href))
      .map((n) => ({ id: `p${n.href}`, group: "Pages", label: n.label, hint: n.href, icon: /^https?:/.test(n.href) ? "external-link" : "file", run: to(n.href) }));
    return [
      ...pages,
      ...(projects || []).map((p) => ({ id: `w${p.slug}`, group: "Projects", label: p.title, hint: p.industry, icon: "folder-open", run: to(`/work/${p.slug}`) })),
      ...(services || []).map((s) => ({ id: `s${s.slug}`, group: "Services", label: s.title, hint: s.summary, icon: s.icon || "layers", run: to(`/services/${s.slug}`) })),
      ...(posts?.items || []).map((p) => ({ id: `b${p.slug}`, group: "Writing", label: p.title, hint: p.category, icon: "file-text", run: to(`/writing/${p.slug}`) })),
      { id: "a-book", group: "Actions", label: "Book a call", hint: "Pick a time", icon: "calendar", run: to("/book") },
      ...(email ? [{ id: "a-copy", group: "Actions", label: copied ? "Email copied" : "Copy email address", hint: email, icon: copied ? "check" : "copy", run: () => { navigator.clipboard?.writeText(email).then(() => setCopied(true)); } }] : []),
      { id: "a-theme", group: "Actions", label: resolved === "dark" ? "Switch to light mode" : "Switch to dark mode", icon: resolved === "dark" ? "sun" : "moon", run: () => { setMode(resolved === "dark" ? "light" : "dark"); onClose(); } },
    ];
  }, [nav, projects, services, posts, email, copied, resolved, go, onClose, setMode]);

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return all;
    return all.filter((x) => `${x.label} ${x.hint || ""} ${x.group}`.toLowerCase().includes(s));
  }, [all, q]);
  useEffect(() => setI(0), [q]);
  useEffect(() => { list.current?.querySelector(`[data-i="${i}"]`)?.scrollIntoView({ block: "nearest" }); }, [i]);

  const key = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") onClose();
    else if (e.key === "ArrowDown") { e.preventDefault(); setI((x) => Math.min(shown.length - 1, x + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setI((x) => Math.max(0, x - 1)); }
    else if (e.key === "Enter") { e.preventDefault(); shown[i]?.run(); }
  };

  let last = "";
  return (
    <div className="fixed inset-0 z-[90] flex items-start justify-center px-4 pt-[12vh]" role="dialog" aria-modal="true" aria-label="Search">
      <button type="button" aria-label="Close search" onClick={onClose} className="absolute inset-0 animate-fade bg-paper/60 backdrop-blur-md" />
      <div className="relative w-full max-w-xl animate-pop overflow-hidden rounded-[26px] bg-surface shadow-lift ring-1 ring-ink/5">
        <div className="flex items-center gap-3 border-b border-ink/[.07] px-5">
          <Icon name="search" size={18} className="text-muted" />
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={key} placeholder="Search projects, writing, services…" aria-label="Search"
            className="h-16 min-w-0 flex-1 bg-transparent text-[16px] text-ink outline-none placeholder:text-muted" />
          <kbd className="rounded-full bg-sunken px-2 py-0.5 font-mono text-[11px] text-muted">Esc</kbd>
        </div>
        <div ref={list} className="max-h-[52vh] overflow-y-auto p-2" role="listbox">
          {shown.length === 0 && <p className="px-4 py-10 text-center text-sm text-muted">Nothing matches “{q}”. Try a project name, a technology or a topic.</p>}
          {shown.map((x, k) => {
            const head = x.group !== last ? (last = x.group) : null;
            return (
              <div key={x.id}>
                {head && <p className="px-3 pb-1.5 pt-3 text-[12px] font-medium text-muted">{head}</p>}
                <button type="button" data-i={k} role="option" aria-selected={k === i} onMouseMove={() => setI(k)} onClick={x.run}
                  className={cx("flex w-full items-center gap-3 rounded-[14px] px-3 py-2.5 text-left transition-colors", k === i ? "bg-ink text-paper" : "text-ink")}>
                  <span className={cx("flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px]", k === i ? "bg-paper/15" : "bg-sunken")}><Icon name={x.icon} size={15} /></span>
                  <span className="min-w-0 flex-1"><span className="block truncate text-[14.5px] font-medium">{x.label}</span>{x.hint && <span className={cx("block truncate text-[12.5px]", k === i ? "text-paper/60" : "text-muted")}>{x.hint}</span>}</span>
                  {k === i && <Icon name="corner-down-left" size={14} className="shrink-0 opacity-60" />}
                </button>
              </div>
            );
          })}
        </div>
        <div className="flex items-center gap-4 border-t border-ink/[.07] px-5 py-2.5 text-[12px] text-muted">
          <span><kbd className="font-mono">↑↓</kbd> to move</span><span><kbd className="font-mono">↵</kbd> to open</span><span className="ml-auto">Press <kbd className="font-mono">/</kbd> anywhere</span>
        </div>
      </div>
    </div>
  );
}
