import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { ArrowLeft, Save, Eye, EyeOff, Copy, Trash2, Plus, Settings2, ExternalLink, AlertTriangle, ChevronUp, ChevronDown, Paintbrush, PenLine, X } from "lucide-react";
import type { Page, PageSection } from "../../lib/types";
import { api, errMsg } from "../../lib/api";
import { cx, pagePath, slugify } from "../../lib/utils";
import { SECTION_GROUPS, SECTION_DEFS, STYLE_FIELDS, getSectionDef, newSectionId, type SectionDef } from "../../content/sections";
import { mergeBlock } from "../../content/registry";
import { PREVIEW_PAGE_KEY, usePagesCtx } from "../../content/PagesContext";
import { Icon } from "../../components/ui/Icon";
import { Btn, Card, Field, TextInput, TextArea, Toggle, Badge } from "../components/fields";
import { Modal, ConfirmDelete } from "../components/Modal";
import { SortableList } from "../components/SortableList";
import { BlockForm } from "../components/BlockForm";
import { ImagePicker } from "../components/MediaPicker";
import { SeoPreview } from "../components/SeoPreview";

type EditablePage = Page & { _id: string };
const GROUPS = SECTION_GROUPS;
const STYLE_DEFAULTS = { _bg: "auto", _spacing: "normal", _anchor: "" };

const plain = (v: unknown) => (typeof v === "string" ? v.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim() : "");

/** A short human label for a section row: its title, or the first slide's title. */
function summary(s: PageSection) {
  const d = s.data || {};
  return plain(d.title) || plain(d.slides?.[0]?.title) || plain(d.eyebrow) || plain(d.body).slice(0, 60) || plain(d.text).slice(0, 60);
}

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

export default function PageBuilder() {
  const { id } = useParams();
  const navigate = useNavigate();
  const pagesCtx = usePagesCtx();
  const [page, setPage] = useState<EditablePage | null>(null);
  const [loadError, setLoadError] = useState("");
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [panel, setPanel] = useState<"content" | "appearance">("content");
  const [library, setLibrary] = useState<{ at: number } | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [del, setDel] = useState<PageSection | null>(null);

  useEffect(() => {
    let alive = true;
    api.get<EditablePage>(`/admin/pages/${id}`)
      .then((r) => { if (!alive) return; setPage(r.data); setSelected(r.data.sections?.[0]?.id ?? null); })
      .catch((e) => alive && setLoadError(errMsg(e)));
    return () => { alive = false; };
  }, [id]);

  // Warn before closing the tab with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const update = useCallback((fn: (p: EditablePage) => EditablePage) => {
    setPage((p) => (p ? fn(p) : p));
    setDirty(true);
  }, []);
  const setSections = (fn: (s: PageSection[]) => PageSection[]) => update((p) => ({ ...p, sections: fn(p.sections || []) }));
  const patchSection = (sid: string, patch: Partial<PageSection>) => setSections((list) => list.map((s) => (s.id === sid ? { ...s, ...patch } : s)));

  const save = useCallback(async () => {
    if (!page) return;
    if (!page.title.trim()) return toast.error("The page needs a title");
    setBusy(true);
    try {
      const body = { title: page.title, slug: page.isHome ? page.slug : slugify(page.slug), isPublished: page.isPublished, seo: page.seo, sections: page.sections };
      const r = await api.patch<EditablePage>(`/admin/pages/${page._id}`, body);
      setPage(r.data); setDirty(false); pagesCtx.clear();
      toast.success("Page saved — changes are live");
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  }, [page, pagesCtx]);

  // Ctrl/Cmd + S saves.
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") { e.preventDefault(); if (dirty && !busy) save(); } };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [dirty, busy, save]);

  const preview = () => {
    if (!page) return;
    try { localStorage.setItem(PREVIEW_PAGE_KEY, JSON.stringify(page)); } catch { toast.error("Preview storage is unavailable in this browser"); return; }
    window.open(`${pagePath(page)}?preview=1`, "_blank", "noopener");
  };

  const addSection = (def: SectionDef, at: number) => {
    const s: PageSection = { id: newSectionId(), type: def.type, hidden: false, data: clone(def.defaults) };
    setSections((list) => [...list.slice(0, at), s, ...list.slice(at)]);
    setSelected(s.id); setPanel("content"); setLibrary(null);
    toast.success(`${def.label} added — edit it on the right`);
  };
  const duplicate = (s: PageSection) => {
    const copy: PageSection = { ...clone(s), id: newSectionId() };
    setSections((list) => { const i = list.findIndex((x) => x.id === s.id); return [...list.slice(0, i + 1), copy, ...list.slice(i + 1)]; });
    setSelected(copy.id);
  };
  const move = (s: PageSection, dir: -1 | 1) => setSections((list) => {
    const i = list.findIndex((x) => x.id === s.id); const j = i + dir;
    if (j < 0 || j >= list.length) return list;
    const next = [...list]; [next[i], next[j]] = [next[j], next[i]]; return next;
  });

  const current = page?.sections.find((s) => s.id === selected) || null;
  const currentDef = current ? getSectionDef(current.type) : undefined;
  const contentValue = useMemo(() => (current && currentDef ? mergeBlock(currentDef.defaults, current.data) : {}), [current, currentDef]);
  const styleValue = useMemo(() => ({ ...STYLE_DEFAULTS, ...(current?.data || {}) }), [current]);

  if (loadError) return <Card className="p-10 text-center"><p className="mb-4 text-sm text-red-700">{loadError}</p><Link to="/admin/pages" className="text-sm font-semibold text-primary">← Back to pages</Link></Card>;
  if (!page) return <Card className="p-10 text-center text-sm text-zinc-500">Loading page…</Card>;

  const back = () => { if (!dirty || window.confirm("Leave without saving your changes?")) navigate("/admin/pages"); };

  return (
    <div>
      {/* Toolbar */}
      <div className="sticky top-14 z-20 -mx-4 mb-6 lg:top-0 flex flex-wrap items-center gap-3 border-b border-zinc-200 bg-paper/90 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
        <button onClick={back} className="rounded-md p-2 text-zinc-500 hover:bg-white hover:text-zinc-900" aria-label="Back to pages"><ArrowLeft size={18} /></button>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="truncate font-heading text-xl tracking-[-.025em] text-zinc-900">{page.title || "Untitled page"}</h1>
            {page.isHome && <Badge tone="primary">home</Badge>}
            {page.isPublished ? <Badge tone="green">published</Badge> : <Badge tone="amber">draft</Badge>}
            {dirty && <Badge tone="amber">unsaved changes</Badge>}
          </div>
          <div className="font-mono text-xs text-zinc-500">{pagePath(page)}</div>
        </div>
        <Btn variant="ghost" onClick={() => setSettingsOpen(true)}><Settings2 size={15} />Page settings</Btn>
        <Btn variant="ghost" onClick={preview} title="Opens your unsaved version in a new tab"><Eye size={15} />Preview</Btn>
        <a href={pagePath(page)} target="_blank" rel="noreferrer" className="hidden rounded-md p-2 text-zinc-500 hover:bg-white hover:text-zinc-900 sm:block" title="Open live page"><ExternalLink size={17} /></a>
        <Btn onClick={save} disabled={busy || !dirty}><Save size={15} />{busy ? "Saving…" : dirty ? "Save changes" : "Saved"}</Btn>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-12">
        {/* Section list */}
        <div className="lg:col-span-5 xl:col-span-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-xs font-semibold text-zinc-500">Sections, top to bottom</h2>
            <Btn variant="ghost" className="!px-2.5 !py-1 text-xs" onClick={() => setLibrary({ at: page.sections.length })}><Plus size={13} />Add section</Btn>
          </div>
          {page.sections.length === 0 ? (
            <button onClick={() => setLibrary({ at: 0 })} className="flex w-full flex-col items-center gap-2 rounded-lg border-2 border-dashed border-zinc-300 bg-white p-10 text-sm text-zinc-500 hover:border-primary hover:text-primary">
              <Plus size={20} />This page is empty — add the first section
            </button>
          ) : (
            <SortableList items={page.sections} getId={(s) => s.id} onReorder={(next) => setSections(() => next)} renderItem={(s, i) => {
              const def = getSectionDef(s.type);
              const active = s.id === selected;
              return (
                <div className={cx("-my-2 -mr-3 flex items-center gap-2 rounded-r-md py-2 pr-2", active && "bg-primary/5")}>
                  <button onClick={() => { setSelected(s.id); setPanel("content"); }} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                    <span className={cx("flex h-9 w-9 shrink-0 items-center justify-center rounded-md", active ? "bg-primary text-white" : "bg-zinc-100 text-zinc-600")}>
                      {def ? <Icon name={def.icon} size={17} /> : <AlertTriangle size={16} />}
                    </span>
                    <span className="min-w-0">
                      <span className={cx("block truncate text-sm font-semibold", s.hidden ? "text-zinc-400 line-through" : "text-zinc-800")}>{def?.label || `Unknown section (${s.type})`}</span>
                      <span className="block truncate text-xs text-zinc-500">{summary(s) || "—"}</span>
                    </span>
                  </button>
                  <div className="flex shrink-0 items-center">
                    <button title="Move up" disabled={i === 0} onClick={() => move(s, -1)} className="rounded p-1.5 text-zinc-400 hover:text-zinc-800 disabled:opacity-30"><ChevronUp size={15} /></button>
                    <button title="Move down" disabled={i === page.sections.length - 1} onClick={() => move(s, 1)} className="rounded p-1.5 text-zinc-400 hover:text-zinc-800 disabled:opacity-30"><ChevronDown size={15} /></button>
                    <button title={s.hidden ? "Show on site" : "Hide from site"} onClick={() => patchSection(s.id, { hidden: !s.hidden })} className="rounded p-1.5 text-zinc-400 hover:text-zinc-800">{s.hidden ? <EyeOff size={15} /> : <Eye size={15} />}</button>
                  </div>
                </div>
              );
            }} />
          )}
          {page.sections.length > 0 && (
            <button onClick={() => setLibrary({ at: page.sections.length })} className="mt-2 flex w-full items-center justify-center gap-2 rounded-md border border-dashed border-zinc-300 py-3 text-sm font-medium text-zinc-500 hover:border-primary hover:text-primary"><Plus size={15} />Add a section at the end</button>
          )}
          <p className="mt-4 text-xs leading-relaxed text-zinc-500">Drag the handle to reorder. Hidden sections stay saved but aren't shown to visitors. Changes go live when you press <strong>Save</strong>; use <strong>Preview</strong> to check them first.</p>
        </div>

        {/* Editor panel */}
        <div className="lg:sticky lg:top-24 lg:col-span-7 xl:col-span-8">
          {!current ? (
            <Card className="p-10 text-center text-sm text-zinc-500">Select a section on the left to edit it.</Card>
          ) : (
            <Card className="overflow-hidden">
              <div className="flex flex-wrap items-center gap-3 border-b border-zinc-200 px-5 py-4">
                <span className="flex h-10 w-10 items-center justify-center rounded-md bg-primary/10 text-primary">{currentDef ? <Icon name={currentDef.icon} size={19} /> : <AlertTriangle size={18} />}</span>
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-zinc-900">{currentDef?.label || current.type}</div>
                  <div className="text-xs text-zinc-500">{currentDef?.description}</div>
                </div>
                <div className="flex items-center gap-1">
                  <Btn variant="subtle" className="!px-2.5" title="Insert a section below this one" onClick={() => setLibrary({ at: page.sections.findIndex((s) => s.id === current.id) + 1 })}><Plus size={15} /></Btn>
                  <Btn variant="subtle" className="!px-2.5" title="Duplicate section" onClick={() => duplicate(current)}><Copy size={15} /></Btn>
                  <Btn variant="subtle" className="!px-2.5 text-red-700" title="Delete section" onClick={() => setDel(current)}><Trash2 size={15} /></Btn>
                </div>
              </div>
              {current.hidden && <div className="flex items-center justify-between gap-3 border-b border-amber-200 bg-amber-50 px-5 py-2.5 text-sm text-amber-900"><span>This section is hidden from visitors.</span><button className="font-semibold underline" onClick={() => patchSection(current.id, { hidden: false })}>Show it</button></div>}
              {currentDef ? (
                <>
                  <div className="flex gap-1 border-b border-zinc-200 px-5">
                    {([["content", "Content", PenLine], ["appearance", "Appearance", Paintbrush]] as const).map(([k, label, I]) => (
                      <button key={k} onClick={() => setPanel(k)} className={cx("-mb-px inline-flex items-center gap-1.5 border-b-2 px-3 py-3 text-sm font-semibold", panel === k ? "border-primary text-primary" : "border-transparent text-zinc-500 hover:text-zinc-800")}><I size={14} />{label}</button>
                    ))}
                  </div>
                  <div className="max-h-none p-5 lg:max-h-[calc(100vh-17rem)] lg:overflow-y-auto">
                    {panel === "content"
                      ? <BlockForm key={current.id} fields={currentDef.fields} value={contentValue} onChange={(next) => patchSection(current.id, { data: { ...current.data, ...next } })} />
                      : <BlockForm key={`${current.id}-style`} fields={STYLE_FIELDS} value={styleValue} onChange={(next) => patchSection(current.id, { data: { ...current.data, ...next } })} />}
                  </div>
                </>
              ) : (
                <div className="p-5 text-sm text-zinc-600">This section type (<code>{current.type}</code>) isn't recognised by this version of the site, so it's skipped on the public page. You can delete it safely.</div>
              )}
            </Card>
          )}
        </div>
      </div>

      {/* Section library */}
      <Modal open={!!library} onClose={() => setLibrary(null)} title="Add a section" wide>
        <div className="space-y-6">
          {GROUPS.map((g) => {
            const defs = SECTION_DEFS.filter((d) => d.group === g);
            if (!defs.length) return null;
            return (
              <div key={g}>
                <h3 className="mb-2 text-xs font-semibold text-zinc-500">{g}</h3>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {defs.map((d) => (
                    <button key={d.type} onClick={() => library && addSection(d, library.at)} className="group flex items-start gap-3 rounded-lg bg-surface shadow-inset p-4 text-left transition hover:-tranzinc-y-0.5 hover:border-primary hover:shadow-md">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-zinc-100 text-zinc-600 transition group-hover:bg-primary group-hover:text-white"><Icon name={d.icon} size={19} /></span>
                      <span><span className="block font-heading text-[16px] tracking-[-.02em] text-ink">{d.label}</span><span className="mt-0.5 block text-xs leading-relaxed text-zinc-500">{d.description}</span></span>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </Modal>

      {/* Page settings */}
      <Modal open={settingsOpen} onClose={() => setSettingsOpen(false)} title="Page settings" footer={<Btn onClick={() => setSettingsOpen(false)}><X size={14} />Done</Btn>}>
        <div className="space-y-5">
          <Field label="Page title" hint="Used in the browser tab and admin lists"><TextInput value={page.title} onChange={(e) => update((p) => ({ ...p, title: e.target.value }))} /></Field>
          <Field label="Web address" hint={page.isHome ? "The home page always lives at /" : `Visitors reach this page at /${slugify(page.slug) || "…"} — remember to update menu links if you change it.`}>
            <TextInput className="font-mono" disabled={page.isHome} value={page.slug} onChange={(e) => update((p) => ({ ...p, slug: e.target.value }))} />
          </Field>
          <div><Toggle checked={page.isPublished} onChange={(v) => { if (page.isHome && !v) { toast.error("The home page must stay published"); return; } update((p) => ({ ...p, isPublished: v })); }} label="Published (visible to visitors)" /></div>
          <div className="rounded-md border border-zinc-200 bg-zinc-50/60 p-4">
            <div className="mb-3 font-heading text-[17px] tracking-[-.02em] text-ink">Search engines & sharing</div>
            <div className="mb-5"><SeoPreview isHome={page.isHome} path={page.isHome ? "/" : `/${slugify(page.slug)}`} title={page.seo?.title || page.title} description={page.seo?.description} image={page.seo?.image} /></div>
            <div className="space-y-4">
              <Field label="SEO title" hint="Leave empty to use the page title"><TextInput value={page.seo?.title || ""} onChange={(e) => update((p) => ({ ...p, seo: { ...p.seo, title: e.target.value } }))} /></Field>
              <Field label="Description" hint={`${(page.seo?.description || "").length}/160 characters — shown under the link in Google`}><TextArea rows={3} value={page.seo?.description || ""} onChange={(e) => update((p) => ({ ...p, seo: { ...p.seo, description: e.target.value } }))} /></Field>
              <ImagePicker label="Share image" hint="Shown when the page is shared on WhatsApp, Facebook, etc." value={page.seo?.image || ""} onChange={(v) => update((p) => ({ ...p, seo: { ...p.seo, image: v } }))} />
            </div>
          </div>
        </div>
      </Modal>

      <ConfirmDelete open={!!del} onClose={() => setDel(null)} what="section" onConfirm={() => {
        const d = del!; const idx = page.sections.findIndex((s) => s.id === d.id);
        setSections((list) => list.filter((s) => s.id !== d.id));
        const next = page.sections[idx + 1] || page.sections[idx - 1];
        setSelected(next && next.id !== d.id ? next.id : null);
      }} />
    </div>
  );
}
