import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Download, Loader2, Shuffle, Sparkles, UploadCloud } from "lucide-react";
import { api, errMsg } from "../../lib/api";
import type { MediaAsset } from "../../lib/types";
import { cx } from "../../lib/utils";
import { Btn, Field, Select, TextInput, Toggle } from "../components/fields";
import { Modal } from "../components/Modal";
import { contrast, drawCover, PALETTE, PRESETS, SIZES, TEMPLATES, type CoverOptions } from "./templates";

export const BASE: CoverOptions = {
  template: "terminal", text: "$ npm run deploy", subtext: "", label: "", index: "",
  bg: PALETTE.green, card: PALETTE.paper, accent: PALETTE.wine, text2: PALETTE.ink, ink: PALETTE.ink,
  grain: true, seed: 7, width: 1600, height: 1000,
};

/** Picks a sensible starting template from a project's or post's words. */
export function guessTemplate(words: string) {
  const w = words.toLowerCase();
  const rules: [RegExp, string][] = [
    [/invoice|billing|receipt|account/, "invoice"], [/email|sms|reach|message|newsletter|campaign/, "envelope"], [/pay|payment|stripe|paystack|wallet/, "payment"],
    [/host|server|infra|deploy|devops|aws|cloud/, "servers"], [/comply|compliance|deadline|calendar|schedule|reminder/, "calendar"], [/vote|voting|election|ballot/, "ballot"],
    [/gallery|photo|image|album/, "frames"], [/code review|debt|lint|static analysis|ai-assisted|code/, "code"], [/academy|learn|course|tutor|education|school/, "book"],
    [/step|productiv|habit|progress|growth/, "steps"], [/\bapi\b|endpoint|rest|graphql/, "api"],
  ];
  return rules.find(([re]) => re.test(w))?.[1] || "terminal";
}

/** Starting options for a collection item (used by the editors and the Cover Studio page). */
export function defaultsFor(kind: string, item: Record<string, any> | null | undefined, index?: number): Partial<CoverOptions> {
  if (!item) return {};
  if (kind === "posts") {
    const words = String(item.title || "").split(" ");
    return { template: "headline", text: item.title || "", subtext: words.slice(-2).join(" "), label: item.category || "Writing", index: "",
      bg: PALETTE.green, card: PALETTE.paper, accent: PALETTE.sun, text2: PALETTE.paper, seed: hash(item.title || "post") };
  }
  const title = item.title || item.name || "";
  const template = guessTemplate(`${title} ${item.summary || ""} ${(item.stack || []).join(" ")} ${item.industry || ""}`);
  const text = template === "api" ? "GET /api/v1/" + (item.slug || "items") : template === "code" ? "debt: low" : template === "invoice" ? "TOTAL  ₦ 480,000" : template === "terminal" ? `$ npm run ${item.slug || "build"}` : "";
  return { template, text, subtext: template === "code" ? "smells: 3" : template === "api" ? "200 OK" : "", label: title, index: index != null ? String(index + 1).padStart(2, "0") : "", seed: hash(title || "x") };
}
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0) % 100000 || 7; };

/** Editors provide the item being edited so "Generate" can pre-fill the cover. */
export const CoverContext = createContext<{ kind: string; item: Record<string, any> | null; index?: number } | null>(null);
export const useCoverContext = () => useContext(CoverContext);

function Swatches({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {Object.entries(PALETTE).map(([k, hex]) => (
        <button key={k} type="button" title={k} onClick={() => onChange(hex)} className={cx("h-7 w-7 rounded-full border-2 transition", value.toLowerCase() === hex.toLowerCase() ? "border-zinc-900 ring-2 ring-sun ring-offset-1" : "border-zinc-300 hover:border-zinc-900")} style={{ background: hex }} />
      ))}
      <label className="relative h-7 w-7 cursor-pointer overflow-hidden rounded-full border-2 border-dashed border-zinc-400" title="Custom colour">
        <input type="color" value={value} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
        <span className="flex h-full items-center justify-center text-[10px] font-bold text-zinc-500">+</span>
      </label>
    </div>
  );
}

function Thumb({ o, active, onClick, name }: { o: CoverOptions; active: boolean; onClick: () => void; name: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => { if (ref.current) drawCover(ref.current, { ...o, width: 480, height: 300, grain: false, label: "", index: "" }); }, [o]);
  return (
    <button type="button" onClick={onClick} className={cx("overflow-hidden rounded-lg border-2 text-left transition", active ? "border-zinc-900 shadow-[3px_3px_0_0_rgb(var(--dl-sun))]" : "border-zinc-200 hover:border-zinc-500")}>
      <canvas ref={ref} className="block aspect-[16/10] w-full" />
      <span className="block truncate px-2 py-1 text-[11px] font-semibold text-zinc-700">{name}</span>
    </button>
  );
}

/**
 * Cover Studio — design a poster-style cover in the browser, then download it or save it to
 * the media library (S3) and use it. `inline` renders without a modal (Admin → Cover Studio).
 */
export function CoverStudio({ initial, onSaved, saveLabel = "Save & use", inline, fileName = "cover" }: { initial?: Partial<CoverOptions>; onSaved?: (url: string, asset: MediaAsset) => void | Promise<void>; saveLabel?: string; inline?: boolean; fileName?: string }) {
  const [o, setO] = useState<CoverOptions>({ ...BASE, ...(initial || {}) });
  const [busy, setBusy] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [fontsReady, setFontsReady] = useState(false);
  const set = (p: Partial<CoverOptions>) => setO((x) => ({ ...x, ...p }));
  // Reset only when the item being designed changes (not on every parent render).
  const initKey = JSON.stringify(initial || {});
  const memo = useRef<Record<string, { text: string; subtext: string }>>({});
  useEffect(() => { setO({ ...BASE, ...(initial || {}) }); memo.current = {}; }, [initKey]); // eslint-disable-line react-hooks/exhaustive-deps
  /** Switch template, remembering the text typed for each one. */
  const pick = (key: string) => {
    if (key === o.template) return;
    memo.current[o.template] = { text: o.text, subtext: o.subtext };
    const t = TEMPLATES.find((x) => x.key === key)!;
    const fromInitial = initial?.template === key ? { text: initial.text || "", subtext: initial.subtext || "" } : null;
    const headline = key === "headline" && o.label ? { text: o.label, subtext: o.label.split(" ").slice(-1)[0] } : null;
    const next = memo.current[key] || fromInitial || headline || { text: t.defaults.text || "", subtext: t.defaults.subtext || "" };
    set({ template: key, ...next });
  };
  useEffect(() => {
    const f = (document as any).fonts;
    if (!f?.load) { setFontsReady(true); return; }
    Promise.all(['700 40px "JetBrains Mono"', '800 80px "Bricolage Grotesque"'].map((x) => f.load(x))).catch(() => {}).finally(() => setFontsReady(true));
  }, []);
  useEffect(() => { if (canvas.current) drawCover(canvas.current, o); }, [o, fontsReady]);
  const tpl = TEMPLATES.find((t) => t.key === o.template) || TEMPLATES[0];
  const size = SIZES.find((s) => s.w === o.width && s.h === o.height)?.key || "cover";
  const thumbs = useMemo(() => TEMPLATES.map((t) => ({ t, o: { ...o, template: t.key, ...(t.key === o.template ? {} : t.defaults) } })), [o]);

  const blob = () => new Promise<Blob>((res, rej) => canvas.current!.toBlob((b) => (b ? res(b) : rej(new Error("Could not create the image"))), "image/jpeg", 0.9));
  const name = `${(fileName || "cover").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "cover"}-${Date.now().toString(36)}.jpg`;
  const download = async () => { const url = URL.createObjectURL(await blob()); const a = document.createElement("a"); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); };
  const save = async () => {
    setBusy(true);
    try {
      const fd = new FormData(); fd.append("files", new File([await blob()], name, { type: "image/jpeg" })); fd.append("folder", "covers");
      const r = await api.post<MediaAsset>("/admin/media", fd, { headers: { "Content-Type": "multipart/form-data" } });
      await onSaved?.(r.data.url, r.data);
      toast.success("Cover saved to your media library");
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };

  return (
    <div className={cx("grid gap-6", inline ? "xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]" : "lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]")}>
      <div className="space-y-4">
        <div className="overflow-hidden rounded-xl border-2 border-zinc-900 bg-zinc-100 shadow-[4px_4px_0_0_rgb(var(--ink))]">
          <canvas ref={canvas} className="block h-auto w-full" style={{ aspectRatio: `${o.width} / ${o.height}` }} aria-label="Cover preview" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={size} onChange={(e) => { const s = SIZES.find((x) => x.key === e.target.value)!; set({ width: s.w, height: s.h }); }} className="!w-auto">
            {SIZES.map((s) => <option key={s.key} value={s.key}>{s.name}</option>)}
          </Select>
          <Btn variant="ghost" onClick={() => set({ seed: Math.floor(Math.random() * 99999) + 1 })} title="Shuffle line lengths and positions"><Shuffle size={14} />Shuffle</Btn>
          <span className="px-1"><Toggle checked={o.grain} onChange={(v) => set({ grain: v })} label="Grain" /></span>
          <span className="ml-auto" />
          <Btn variant="ghost" onClick={download}><Download size={14} />Download</Btn>
          {onSaved && <Btn onClick={save} disabled={busy}>{busy ? <Loader2 size={14} className="animate-spin" /> : <UploadCloud size={14} />}{busy ? "Saving…" : saveLabel}</Btn>}
        </div>
        <p className="text-xs text-zinc-500">{o.width}×{o.height}px JPEG · saved to Media → “covers” (your S3 bucket) · {tpl.hint}.</p>
      </div>

      <div className="space-y-5">
        <div>
          <p className="mb-2 text-xs font-semibold text-zinc-600">Template</p>
          <div className="grid max-h-[300px] grid-cols-3 gap-2 overflow-y-auto pr-1 sm:grid-cols-4 xl:grid-cols-3">
            {thumbs.map(({ t, o: to }) => <Thumb key={t.key} o={to} name={t.name} active={t.key === o.template} onClick={() => pick(t.key)} />)}
          </div>
        </div>

        {tpl.textLabel !== "(not used)" && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={tpl.textLabel} className={tpl.subLabel ? "" : "sm:col-span-2"}><TextInput value={o.text} onChange={(e) => set({ text: e.target.value })} /></Field>
            {tpl.subLabel && <Field label={tpl.subLabel} hint={o.template === "headline" ? "Words from the headline to highlight" : undefined}><TextInput value={o.subtext} onChange={(e) => set({ subtext: e.target.value })} /></Field>}
          </div>
        )}
        <div className="grid gap-3 sm:grid-cols-[1fr_90px]">
          <Field label="Corner label"><TextInput value={o.label} onChange={(e) => set({ label: e.target.value })} placeholder="e.g. Daily Invoice" /></Field>
          <Field label="Number"><TextInput value={o.index} onChange={(e) => set({ index: e.target.value })} placeholder="01" /></Field>
        </div>

        <div>
          <p className="mb-2 text-xs font-semibold text-zinc-600">Colour presets</p>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <button key={p.name} type="button" onClick={() => set({ bg: p.bg, card: p.card, accent: p.accent, text2: p.text2 })} className="flex items-center gap-1.5 rounded-full border-2 border-zinc-200 py-1 pl-1 pr-2.5 text-[11px] font-semibold text-zinc-700 hover:border-zinc-900">
                <span className="flex overflow-hidden rounded-full border border-zinc-900/30">{[p.bg, p.card, p.accent].map((c) => <span key={c} className="h-4 w-3" style={{ background: c }} />)}</span>{p.name}
              </button>
            ))}
          </div>
        </div>
        <div className="grid gap-3">
          {([["bg", "Background"], ["card", "Card / main shape"], ["accent", "Accent (lines, highlight)"], ["text2", "Text"]] as const).map(([k, l]) => (
            <div key={k} className="flex flex-wrap items-center justify-between gap-2"><span className="text-xs font-semibold text-zinc-600">{l}</span><Swatches value={o[k]} onChange={(v) => set({ [k]: v } as Partial<CoverOptions>)} /></div>
          ))}
          <button type="button" onClick={() => set({ text2: contrast(o.card) })} className="justify-self-start text-[11px] font-semibold text-zinc-500 underline underline-offset-2 hover:text-zinc-900">Auto-pick a readable text colour</button>
        </div>
      </div>
    </div>
  );
}

/** Modal wrapper used by image fields ("Generate" button). */
export function CoverStudioModal({ open, onClose, initial, onUse, fileName }: { open: boolean; onClose: () => void; initial?: Partial<CoverOptions>; onUse: (url: string) => void; fileName?: string }) {
  return (
    <Modal open={open} onClose={onClose} title="Cover Studio" wide>
      <p className="mb-5 flex items-center gap-2 text-sm text-zinc-500"><Sparkles size={15} className="text-sun" />Design a cover in the site's style. It's saved to your media library and set on this field.</p>
      {open && <CoverStudio initial={initial} fileName={fileName} saveLabel="Save & use as cover" onSaved={(url) => { onUse(url); onClose(); }} />}
    </Modal>
  );
}
