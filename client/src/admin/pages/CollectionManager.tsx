import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { ArrowLeft, Copy, ExternalLink, Eye, EyeOff, GripVertical, Plus, Save, Search, Star, Trash2 } from "lucide-react";
import { api, assetUrl, errMsg } from "../../lib/api";
import { cx } from "../../lib/utils";
import { PageHeader } from "../components/AdminLayout";
import { Badge, Btn, Card, Empty, Field, TextArea, TextInput } from "../components/fields";
import { BlockForm } from "../components/BlockForm";
import { ConfirmDelete } from "../components/Modal";
import { SortableList } from "../components/SortableList";
import { ImagePicker } from "../components/MediaPicker";
import { useCrud } from "../components/useCrud";
import { COLLECTIONS, type CollectionConfig } from "../collections";
import { CoverContext } from "../cover/CoverStudio";

type Row = Record<string, any> & { _id: string };

function Thumb({ c, x }: { c: CollectionConfig; x: Row }) {
  const src = c.imageKey ? x[c.imageKey] : "";
  return src
    ? <img src={assetUrl(src)} alt="" className={cx("h-12 w-16 shrink-0 rounded-lg border border-zinc-200 bg-zinc-50", c.imageFit === "contain" ? "object-contain p-1.5" : "object-cover")} />
    : <span className="flex h-12 w-16 shrink-0 items-center justify-center rounded-lg border border-dashed border-zinc-200 bg-zinc-50 text-[10px] font-medium text-zinc-400">No image</span>;
}

/** List screen for any collection in admin/collections.ts. */
export function CollectionList({ name }: { name: string }) {
  const c = COLLECTIONS[name];
  const crud = useCrud<Row>(c.endpoint);
  const navigate = useNavigate();
  const [tab, setTab] = useState(0);
  const [del, setDel] = useState<Row | null>(null);
  const isOn = (x: Row) => x[c.publish.key] === c.publish.on;
  const items = useMemo(() => {
    const list = [...crud.items];
    if (c.sortable) list.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    return c.tabs ? list.filter(c.tabs[tab].test) : list;
  }, [crud.items, tab, c]);

  const patch = async (x: Row, body: Record<string, any>) => { try { await crud.update(x._id, body); } catch (e) { toast.error(errMsg(e)); } };
  const duplicate = async (x: Row) => {
    const { _id, createdAt, updatedAt, __v, slug, order, views, ...rest } = x; void _id; void createdAt; void updatedAt; void __v; void slug; void order; void views;
    try { const r = await api.post(c.endpoint, { ...rest, [c.titleKey]: `${x[c.titleKey]} (copy)`, [c.publish.key]: c.publish.off }); toast.success("Copy created"); navigate(`/admin/${c.key}/${r.data._id}`); }
    catch (e) { toast.error(errMsg(e)); }
  };
  const reorder = async (next: Row[]) => { crud.setItems(next.map((n, i) => ({ ...n, order: i }))); try { await crud.reorder(next.map((n) => n._id)); } catch (e) { toast.error(errMsg(e)); } };

  const row = (x: Row) => (
    <div className="flex items-center gap-4">
      <Link to={`/admin/${c.key}/${x._id}`} className="flex min-w-0 flex-1 items-center gap-4">
        <Thumb c={c} x={x} />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="truncate font-semibold text-zinc-900 hover:text-primary">{x[c.titleKey] || "Untitled"}</span>
            {!isOn(x) && <Badge tone="amber">{c.publish.offLabel}</Badge>}
            {c.featuredKey && x[c.featuredKey] && <Badge tone="primary"><Star size={10} fill="currentColor" />Featured</Badge>}
          </div>
          <p className="mt-0.5 truncate text-xs text-zinc-500">{c.subtitle(x) || "—"}</p>
          {c.stats && <p className="mt-0.5 text-[11px] text-zinc-400">{c.stats(x)}</p>}
        </div>
      </Link>
      <div className="flex shrink-0 items-center gap-0.5 text-zinc-400">
        {c.featuredKey && <button title={x[c.featuredKey] ? "Unfeature" : "Feature"} onClick={() => patch(x, { [c.featuredKey!]: !x[c.featuredKey!] })} className={cx("rounded-lg p-2 hover:bg-zinc-100", x[c.featuredKey] ? "text-amber-500" : "hover:text-zinc-700")}><Star size={15} fill={x[c.featuredKey] ? "currentColor" : "none"} /></button>}
        <button title={isOn(x) ? `Set to ${c.publish.offLabel.toLowerCase()}` : c.publish.onLabel} onClick={() => patch(x, { [c.publish.key]: isOn(x) ? c.publish.off : c.publish.on })} className="rounded-lg p-2 hover:bg-zinc-100 hover:text-zinc-700">{isOn(x) ? <Eye size={15} /> : <EyeOff size={15} />}</button>
        {c.publicPath && <a title="View on site" href={c.publicPath(x)} target="_blank" rel="noreferrer" className="rounded-lg p-2 hover:bg-zinc-100 hover:text-zinc-700"><ExternalLink size={15} /></a>}
        <button title="Duplicate" onClick={() => duplicate(x)} className="rounded-lg p-2 hover:bg-zinc-100 hover:text-zinc-700"><Copy size={15} /></button>
        <button title="Delete" onClick={() => setDel(x)} className="rounded-lg p-2 hover:bg-red-50 hover:text-red-600"><Trash2 size={15} /></button>
      </div>
    </div>
  );

  return (
    <div>
      <PageHeader eyebrow="Content" title={c.title} description={c.description} actions={<Btn onClick={() => navigate(`/admin/${c.key}/new`)}><Plus size={15} />New {c.singular}</Btn>} />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        {c.tabs ? (
          <div className="flex rounded-lg bg-zinc-100 p-1">
            {c.tabs.map((t, i) => <button key={t.label} onClick={() => setTab(i)} className={cx("rounded-md px-3 py-1.5 text-[13px] font-semibold transition", tab === i ? "bg-white text-zinc-950 shadow-sm" : "text-zinc-500 hover:text-zinc-800")}>{t.label} <span className="ml-0.5 text-zinc-400">{crud.items.filter(t.test).length}</span></button>)}
          </div>
        ) : <p className="text-sm text-zinc-500">{crud.items.length} {c.singular}{crud.items.length === 1 ? "" : "s"}{c.sortable ? " · drag to reorder" : ""}</p>}
        <label className="relative w-full sm:w-64"><Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" /><TextInput className="!pl-9" placeholder={`Search ${c.title.toLowerCase()}…`} value={crud.search} onChange={(e) => crud.setSearch(e.target.value)} /></label>
      </div>
      {crud.error && <p className="mb-3 text-sm text-red-600">{crud.error}</p>}
      {crud.loading && !crud.items.length ? <Card className="p-10 text-center text-sm text-zinc-400">Loading…</Card>
        : !items.length ? <Card><Empty icon={<Plus size={20} />} title={crud.search ? "Nothing matches your search" : `No ${c.title.toLowerCase()} yet`} text={crud.search ? undefined : `Create your first ${c.singular} — it can stay private until you publish it.`} action={!crud.search && <Btn onClick={() => navigate(`/admin/${c.key}/new`)}><Plus size={15} />New {c.singular}</Btn>} /></Card>
        : c.sortable && !crud.search ? <SortableList items={items} getId={(x) => x._id} onReorder={reorder} renderItem={(x) => row(x)} />
        : <Card className="divide-y divide-zinc-100">{items.map((x) => <div key={x._id} className="px-4 py-3 transition hover:bg-zinc-50/60"><div className="flex items-center gap-2"><GripVertical size={14} className="hidden text-transparent sm:block" /><div className="flex-1">{row(x)}</div></div></div>)}</Card>}
      <ConfirmDelete open={!!del} onClose={() => setDel(null)} what={c.singular} onConfirm={async () => { try { await crud.remove(del!._id); toast.success("Deleted"); } catch (e) { toast.error(errMsg(e)); } }} />
    </div>
  );
}

/** Two-column editor: content on the left, settings & SEO on the right. */
export function CollectionEditor({ name }: { name: string }) {
  const c = COLLECTIONS[name];
  const { id = "new" } = useParams();
  const navigate = useNavigate();
  const isNew = id === "new";
  const [form, setForm] = useState<Record<string, any> | null>(isNew ? (c.toForm ? c.toForm(c.empty) : { ...c.empty }) : null);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (isNew) { setForm(c.toForm ? c.toForm(c.empty) : { ...c.empty }); return; }
    api.get(`${c.endpoint}/${id}`).then((r) => setForm(c.toForm ? c.toForm(r.data) : r.data)).catch((e) => { toast.error(errMsg(e)); navigate(`/admin/${c.key}`); });
  }, [id, isNew, c, navigate]);
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", h); return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const change = (next: Record<string, any>) => { setForm((f) => ({ ...(f || {}), ...next })); setDirty(true); };
  const save = async (publish?: boolean) => {
    if (!form) return;
    if (!String(form[c.titleKey] || "").trim()) return toast.error("Add a title first");
    setBusy(true);
    try {
      const body = { ...(c.fromForm ? c.fromForm(form) : form) };
      if (publish !== undefined) body[c.publish.key] = publish ? c.publish.on : c.publish.off;
      delete body._id; delete body.createdAt; delete body.updatedAt; delete body.__v;
      const r = isNew ? await api.post(c.endpoint, body) : await api.patch(`${c.endpoint}/${id}`, body);
      setForm(c.toForm ? c.toForm(r.data) : r.data); setDirty(false);
      toast.success(publish ? `${c.singular[0].toUpperCase() + c.singular.slice(1)} published` : "Saved");
      if (isNew) navigate(`/admin/${c.key}/${r.data._id}`, { replace: true });
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") { e.preventDefault(); if (!busy) save(); } };
    window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h);
  });

  if (!form) return <Card className="p-10 text-center text-sm text-zinc-400">Loading…</Card>;
  const on = form[c.publish.key] === c.publish.on;
  const seo = form.seo || { title: "", description: "", image: "" };
  const setSeo = (k: string, v: string) => change({ seo: { ...seo, [k]: v } });

  return (
    <div>
      <div className="sticky top-14 z-20 -mx-4 mb-8 flex flex-wrap items-center gap-3 border-b border-zinc-200 bg-zinc-50/90 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:top-0 lg:-mx-10 lg:px-10">
        <button onClick={() => { if (!dirty || window.confirm("Leave without saving?")) navigate(`/admin/${c.key}`); }} className="rounded-lg p-2 text-zinc-500 hover:bg-white hover:text-zinc-900" aria-label="Back"><ArrowLeft size={18} /></button>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">{c.title}</p>
          <div className="flex items-center gap-2"><h1 className="truncate text-lg font-bold text-zinc-950">{form[c.titleKey] || `New ${c.singular}`}</h1><Badge tone={on ? "green" : "amber"}>{on ? c.publish.onLabel : c.publish.offLabel}</Badge>{dirty && <Badge>Unsaved</Badge>}</div>
        </div>
        {!isNew && c.publicPath && <a href={c.publicPath(form)} target="_blank" rel="noreferrer" className="hidden rounded-lg p-2 text-zinc-500 hover:bg-white hover:text-zinc-900 sm:block" title="View on site"><ExternalLink size={17} /></a>}
        <Btn variant="ghost" onClick={() => save()} disabled={busy}><Save size={15} />Save</Btn>
        {on ? <Btn variant="subtle" onClick={() => save(false)} disabled={busy}>Unpublish</Btn> : <Btn variant="brand" onClick={() => save(true)} disabled={busy}>{c.publish.onLabel === "Visible" ? "Show on site" : "Publish"}</Btn>}
      </div>
      <CoverContext.Provider value={{ kind: c.key, item: form, index: typeof form.order === "number" ? form.order : undefined }}>
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_340px]">
        <Card className="p-6"><BlockForm fields={c.main} value={form} onChange={change} /></Card>
        <div className="space-y-6 lg:sticky lg:top-24">
          <Card className="p-5"><p className="mb-4 text-sm font-semibold text-zinc-900">Settings</p><BlockForm fields={c.side} value={form} onChange={change} /></Card>
          {c.seo && (
            <Card className="p-5">
              <p className="text-sm font-semibold text-zinc-900">Search & sharing</p>
              <div className="mt-3 rounded-lg border border-zinc-200 bg-zinc-50 p-3">
                <p className="truncate text-[13px] font-medium text-[#1a0dab]">{seo.title || form[c.titleKey] || "Page title"}</p>
                <p className="truncate text-[11px] text-emerald-700">{window.location.host}{c.publicPath?.(form)}</p>
                <p className="mt-0.5 line-clamp-2 text-[11px] text-zinc-500">{seo.description || form.summary || form.excerpt || form.description || "Add a description to control what search engines show."}</p>
              </div>
              <div className="mt-4 space-y-4">
                <Field label="SEO title"><TextInput value={seo.title} onChange={(e) => setSeo("title", e.target.value)} placeholder={form[c.titleKey]} /></Field>
                <Field label="Meta description" hint={`${(seo.description || "").length}/160`}><TextArea rows={3} value={seo.description} onChange={(e) => setSeo("description", e.target.value)} /></Field>
                <ImagePicker label="Share image" value={seo.image} onChange={(v) => setSeo("image", v)} />
              </div>
            </Card>
          )}
        </div>
      </div>
      </CoverContext.Provider>
    </div>
  );
}
