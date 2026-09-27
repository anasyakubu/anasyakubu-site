import { useEffect, useRef, useState } from "react";
import { Upload, Search, Trash2, ImageOff, Check, FolderOpen, Link as LinkIcon, Sparkles } from "lucide-react";
import { CoverStudioModal, defaultsFor, useCoverContext } from "../cover/CoverStudio";
import { api, assetUrl, errMsg } from "../../lib/api";
import type { MediaAsset } from "../../lib/types";
import { Modal } from "./Modal";
import { Btn, TextInput, Select, Field } from "./fields";

function fmtSize(b: number) { return b > 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.round(b / 1024)} KB`; }

/** Central media library grid: upload (multi-file, drag & drop), search, folders, select. */
export function MediaLibraryGrid({ onSelect, selectable, multiple, selected = [], onToggle, imagesOnly = true }: {
  onSelect?: (asset: MediaAsset) => void; selectable?: boolean; multiple?: boolean; selected?: string[]; onToggle?: (asset: MediaAsset) => void; imagesOnly?: boolean;
}) {
  const [items, setItems] = useState<MediaAsset[]>([]);
  const [folders, setFolders] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [folder, setFolder] = useState("");
  const [uploadFolder, setUploadFolder] = useState("");
  const [uploading, setUploading] = useState(0);
  const [drag, setDrag] = useState(false);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = async (p = 1) => {
    setLoading(true); setError("");
    try {
      const res = await api.get(`/admin/media?limit=48&page=${p}${search ? `&search=${encodeURIComponent(search)}` : ""}${folder ? `&folder=${encodeURIComponent(folder)}` : ""}${imagesOnly ? "&type=image" : ""}`);
      setItems(p === 1 ? res.data.items : (prev) => [...prev, ...res.data.items]);
      setFolders(res.data.folders || []); setPages(res.data.pages || 1); setPage(p);
    } catch (e) { setError(errMsg(e)); } finally { setLoading(false); }
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(1); }, [folder]);

  const upload = async (files: FileList | File[]) => {
    const list = Array.from(files); if (!list.length) return;
    setUploading(list.length); setError("");
    try {
      const fd = new FormData();
      list.forEach((f) => fd.append("files", f));
      if (uploadFolder || folder) fd.append("folder", uploadFolder || folder);
      await api.post("/admin/media", fd, { headers: { "Content-Type": "multipart/form-data" } });
      await load(1);
    } catch (e) { setError(errMsg(e)); }
    finally { setUploading(0); if (fileRef.current) fileRef.current.value = ""; }
  };

  const updateAlt = async (asset: MediaAsset) => {
    const alt = window.prompt("Alt text (describes the image for screen readers / SEO)", asset.altText);
    if (alt === null) return;
    await api.patch(`/admin/media/${asset._id}`, { altText: alt }); await load(1);
  };
  const remove = async (asset: MediaAsset) => {
    if (!window.confirm(`Delete ${asset.originalName || asset.key}? Anywhere it is used will show a broken image.`)) return;
    await api.delete(`/admin/media/${asset._id}`); await load(1);
  };

  return (
    <div onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); upload(e.dataTransfer.files); }}>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -tranzinc-y-1/2 text-zinc-400" />
          <TextInput placeholder="Search by name or alt text" value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === "Enter" && load(1)} className="pl-9" />
        </div>
        <Select value={folder} onChange={(e) => setFolder(e.target.value)} className="!w-auto"><option value="">All folders</option>{folders.map((f) => <option key={f} value={f}>{f}</option>)}</Select>
        <TextInput placeholder="Upload to folder (optional)" value={uploadFolder} onChange={(e) => setUploadFolder(e.target.value)} className="!w-48" />
        <input ref={fileRef} type="file" multiple accept={imagesOnly ? "image/*" : "image/*,application/pdf,video/mp4"} className="hidden" onChange={(e) => e.target.files && upload(e.target.files)} />
        <Btn onClick={() => fileRef.current?.click()} disabled={uploading > 0}><Upload size={15} />{uploading ? `Uploading ${uploading}…` : "Upload"}</Btn>
      </div>
      {drag && <div className="mb-4 rounded-md border-2 border-dashed border-primary bg-primary/5 p-8 text-center text-sm font-medium text-primary">Drop files to upload</div>}
      {error && <p className="mb-3 text-sm text-red-700">{error}</p>}
      {loading && items.length === 0 ? <p className="py-10 text-center text-sm text-zinc-500">Loading media…</p> : items.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-12 text-zinc-500"><ImageOff size={28} /><p className="text-sm">No files yet. Upload or drag & drop images here.</p></div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {items.map((asset) => {
            const isSel = selected.includes(asset.url);
            const isImg = asset.mimeType.startsWith("image/");
            return (
              <figure key={asset._id} className={`group relative overflow-hidden rounded-md border bg-zinc-50 ${isSel ? "border-primary ring-2 ring-primary/30" : "border-zinc-200"}`}>
                <button type="button" disabled={!selectable} onClick={() => (multiple ? onToggle?.(asset) : onSelect?.(asset))} className={`block w-full ${selectable ? "cursor-pointer" : "cursor-default"}`}>
                  {isImg ? <img src={assetUrl(asset.url)} alt={asset.altText || asset.originalName} className="aspect-square w-full object-cover" loading="lazy" />
                    : <div className="flex aspect-square items-center justify-center text-xs uppercase text-zinc-500">{asset.mimeType.split("/")[1]}</div>}
                </button>
                {isSel && <span className="absolute left-1.5 top-1.5 rounded-full bg-primary p-1 text-white"><Check size={12} /></span>}
                <figcaption className="px-2 py-1.5 text-[11px] text-zinc-600">
                  <div className="truncate font-medium">{asset.originalName || asset.key}</div>
                  <div className="flex items-center justify-between text-zinc-400"><span>{fmtSize(asset.sizeBytes)}{asset.width ? ` · ${asset.width}×${asset.height}` : ""}</span><span className="uppercase">{asset.providerDriver}</span></div>
                </figcaption>
                <div className="absolute right-1 top-1 hidden gap-1 group-hover:flex">
                  <button type="button" onClick={() => navigator.clipboard?.writeText(assetUrl(asset.url))} title="Copy URL" className="rounded bg-white/95 p-1 text-zinc-700 shadow"><LinkIcon size={12} /></button>
                  <button type="button" onClick={() => updateAlt(asset)} title="Edit alt text" className="rounded bg-white/95 px-1.5 py-1 text-[10px] font-semibold shadow">ALT</button>
                  <button type="button" onClick={() => remove(asset)} title="Delete" className="rounded bg-white/95 p-1 text-red-700 shadow"><Trash2 size={12} /></button>
                </div>
              </figure>
            );
          })}
        </div>
      )}
      {page < pages && <div className="mt-4 text-center"><Btn variant="ghost" onClick={() => load(page + 1)}>Load more</Btn></div>}
    </div>
  );
}

/** Single image field with preview, library picker and direct URL entry. */
export function ImagePicker({ value, onChange, label = "Image", hint, generate = true }: { value: string; onChange: (url: string) => void; label?: string; hint?: string; generate?: boolean }) {
  const [open, setOpen] = useState(false);
  const [studio, setStudio] = useState(false);
  const ctx = useCoverContext();
  const social = /share|social|og/i.test(label);
  const initial = { ...defaultsFor(ctx?.kind || "", ctx?.item, ctx?.index), ...(social ? { width: 1200, height: 630 } : {}) };
  const [urlMode, setUrlMode] = useState(false);
  return (
    <div>
      <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-zinc-600">{label}</span>
      <div className="flex items-center gap-3">
        {value ? <img src={assetUrl(value)} alt="" className="h-16 w-24 rounded border border-zinc-200 object-cover" /> : <span className="flex h-16 w-24 items-center justify-center rounded border border-dashed border-zinc-300 text-xs text-zinc-400">None</span>}
        <div className="flex flex-wrap gap-2">
          <Btn variant="ghost" onClick={() => setOpen(true)}><FolderOpen size={14} />Library</Btn>
          {generate && <Btn variant="ghost" onClick={() => setStudio(true)} title="Design a cover in the site's style"><Sparkles size={14} />Generate</Btn>}
          <Btn variant="ghost" onClick={() => setUrlMode((v) => !v)}><LinkIcon size={14} />URL</Btn>
          {value && <Btn variant="subtle" onClick={() => onChange("")}>Remove</Btn>}
        </div>
      </div>
      {urlMode && <TextInput className="mt-2" placeholder="https://… or /uploads/…" value={value} onChange={(e) => onChange(e.target.value)} />}
      {hint && <span className="mt-1 block text-xs text-zinc-500">{hint}</span>}
      <Modal open={open} onClose={() => setOpen(false)} title="Media library" wide>
        <MediaLibraryGrid selectable onSelect={(a) => { onChange(a.url); setOpen(false); }} />
      </Modal>
      {generate && <CoverStudioModal open={studio} onClose={() => setStudio(false)} initial={initial} onUse={onChange} fileName={ctx?.item?.slug || ctx?.item?.title || label} />}
    </div>
  );
}

/** Pick several images at once (for galleries/albums). Returns the chosen assets. */
export function MultiImagePicker({ open, onClose, onAdd }: { open: boolean; onClose: () => void; onAdd: (assets: MediaAsset[]) => void }) {
  const [chosen, setChosen] = useState<MediaAsset[]>([]);
  const toggle = (a: MediaAsset) => setChosen((prev) => (prev.some((x) => x._id === a._id) ? prev.filter((x) => x._id !== a._id) : [...prev, a]));
  return (
    <Modal open={open} onClose={onClose} title="Add images from library" wide
      footer={<><span className="mr-auto self-center text-sm text-zinc-500">{chosen.length} selected</span><Btn variant="ghost" onClick={onClose}>Cancel</Btn><Btn disabled={!chosen.length} onClick={() => { onAdd(chosen); setChosen([]); onClose(); }}>Add {chosen.length || ""} image{chosen.length === 1 ? "" : "s"}</Btn></>}>
      <MediaLibraryGrid selectable multiple selected={chosen.map((c) => c.url)} onToggle={toggle} />
    </Modal>
  );
}

export function UrlField({ label, value, onChange, hint }: { label: string; value: string; onChange: (v: string) => void; hint?: string }) {
  return <Field label={label} hint={hint}><TextInput value={value} onChange={(e) => onChange(e.target.value)} placeholder="/page or https://…" /></Field>;
}
