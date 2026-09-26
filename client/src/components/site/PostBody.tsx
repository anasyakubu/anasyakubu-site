import { useEffect, useRef, useState } from "react";
import hljs from "highlight.js/lib/common";
import { cx } from "../../lib/utils";

export interface TocItem { id: string; text: string }
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "section";
const LABEL: Record<string, string> = { ts: "TypeScript", typescript: "TypeScript", js: "JavaScript", javascript: "JavaScript", tsx: "TSX", jsx: "JSX", py: "Python", python: "Python", bash: "Terminal", sh: "Terminal", shell: "Terminal", json: "JSON", yaml: "YAML", yml: "YAML", sql: "SQL", css: "CSS", html: "HTML", xml: "XML", php: "PHP", go: "Go", dockerfile: "Dockerfile", diff: "Diff", plaintext: "Text" };

/**
 * Renders a post body and upgrades it in place: code blocks get syntax highlighting,
 * a language label and a copy button; h2 headings get anchors for the table of contents.
 */
export function PostBody({ html, className, onToc }: { html: string; className?: string; onToc?: (items: TocItem[]) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    // The HTML is set here (not via dangerouslySetInnerHTML) so React never re-applies it over the enhancements below.
    root.innerHTML = html;
    root.querySelectorAll<HTMLElement>("pre").forEach((pre) => {
      const code = pre.querySelector("code") || pre;
      const lang = (code.className.match(/language-([\w-]+)/) || [])[1] || "";
      try { if (lang && hljs.getLanguage(lang)) code.innerHTML = hljs.highlight(code.textContent || "", { language: lang }).value; else hljs.highlightElement(code as HTMLElement); } catch { /* leave as plain text */ }
      const wrap = document.createElement("div"); wrap.className = "dl-code not-prose";
      const bar = document.createElement("div"); bar.className = "dl-code-bar";
      const dots = `<span style="display:flex;gap:6px;align-items:center"><i style="width:10px;height:10px;border-radius:99px;background:#E24A6E"></i><i style="width:10px;height:10px;border-radius:99px;background:#F2A91E"></i><i style="width:10px;height:10px;border-radius:99px;background:#3FA66A"></i><span style="margin-left:8px">${LABEL[lang] || lang || "Code"}</span></span>`;
      bar.innerHTML = dots;
      const btn = document.createElement("button"); btn.type = "button"; btn.textContent = "Copy"; btn.className = "rounded-md border border-white/15 px-2 py-0.5 font-mono text-[11px] normal-case tracking-normal text-[#EDE7DB] hover:bg-white/10";
      btn.onclick = () => { navigator.clipboard?.writeText(code.textContent || "").then(() => { btn.textContent = "Copied"; window.setTimeout(() => (btn.textContent = "Copy"), 1600); }); };
      bar.appendChild(btn);
      pre.replaceWith(wrap); wrap.append(bar, pre);
    });
    const used = new Set<string>();
    const toc: TocItem[] = [];
    root.querySelectorAll<HTMLElement>("h2").forEach((h) => {
      let id = h.id || slug(h.textContent || ""); while (used.has(id)) id += "-x"; used.add(id); h.id = id; h.classList.add("scroll-mt-28");
      toc.push({ id, text: h.textContent || "" });
    });
    root.querySelectorAll<HTMLAnchorElement>("a[href^='http']").forEach((a) => { a.target = "_blank"; a.rel = "noreferrer"; });
    onToc?.(toc);
  }, [html, onToc]);
  return <div ref={ref} className={cx("dl-prose", className)} />;
}

/** Highlights the heading currently on screen. */
export function useActiveHeading(ids: string[]) {
  const [active, setActive] = useState("");
  useEffect(() => {
    if (!ids.length) return;
    const io = new IntersectionObserver((entries) => { const v = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]; if (v) setActive(v.target.id); }, { rootMargin: "-20% 0px -70% 0px" });
    ids.forEach((id) => { const el = document.getElementById(id); if (el) io.observe(el); });
    return () => io.disconnect();
  }, [ids]);
  return active;
}
