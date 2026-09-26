import { useState } from "react";
import { ChevronDown, ChevronUp, Plus, Trash2, Copy } from "lucide-react";
import type { FieldDef } from "../../content/registry";
import { Field, TextInput, TextArea, Select, Toggle, Btn } from "./fields";
import { ImagePicker } from "./MediaPicker";
import { RichTextEditor } from "./RichTextEditor";
import { SortableList } from "./SortableList";
import { Icon } from "../../components/ui/Icon";

/**
 * Renders a form from a field schema. Used for every content block so new
 * sections never need a custom admin screen.
 */
export function BlockForm({ fields, value, onChange }: { fields: FieldDef[]; value: Record<string, any>; onChange: (next: Record<string, any>) => void }) {
  const set = (k: string, v: any) => onChange({ ...value, [k]: v });
  return (
    <div className="space-y-5">
      {fields.map((f) => <FieldControl key={f.key} field={f} value={value?.[f.key]} onChange={(v) => set(f.key, v)} />)}
    </div>
  );
}

function emptyItem(fields: FieldDef[]) {
  const o: Record<string, any> = {};
  for (const f of fields) o[f.key] = f.type === "boolean" ? false : f.type === "list" || f.type === "tags" ? [] : f.type === "number" ? 0 : f.type === "select" ? (f.options?.[0] ?? "") : "";
  return o;
}

export function FieldControl({ field: f, value, onChange }: { field: FieldDef; value: any; onChange: (v: any) => void }) {
  switch (f.type) {
    case "text":
      return f.multiline
        ? <Field label={f.label} hint={f.hint}><TextArea rows={2} value={value ?? ""} onChange={(e) => onChange(e.target.value)} /></Field>
        : <Field label={f.label} hint={f.hint}><TextInput value={value ?? ""} onChange={(e) => onChange(e.target.value)} /></Field>;
    case "link":
      return <Field label={f.label} hint={f.hint || "Internal path (/contact), anchor (#top), tel:, mailto: or https://…"}><TextInput value={value ?? ""} onChange={(e) => onChange(e.target.value)} /></Field>;
    case "textarea":
      return <Field label={f.label} hint={f.hint}><TextArea rows={4} value={value ?? ""} onChange={(e) => onChange(e.target.value)} /></Field>;
    case "richtext":
      return <Field label={f.label} hint={f.hint}><RichTextEditor value={value ?? ""} onChange={onChange} tall={f.key === "body"} /></Field>;
    case "number":
      return <Field label={f.label} hint={f.hint}><TextInput type="number" value={value ?? 0} onChange={(e) => onChange(Number(e.target.value))} /></Field>;
    case "boolean":
      return <div><Toggle checked={!!value} onChange={onChange} label={f.label} />{f.hint && <span className="mt-1 block text-xs text-zinc-500">{f.hint}</span>}</div>;
    case "select":
      return <Field label={f.label} hint={f.hint}><Select value={value ?? ""} onChange={(e) => onChange(e.target.value)}>{(f.options || []).map((o) => <option key={o} value={o}>{o}</option>)}</Select></Field>;
    case "image":
      return <ImagePicker label={f.label} value={value ?? ""} onChange={onChange} hint={f.hint} />;
    case "icon":
      return (
        <Field label={f.label} hint={f.hint}>
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded border border-zinc-200 bg-zinc-50 text-primary"><Icon name={value} size={18} /></span>
            <TextInput value={value ?? ""} onChange={(e) => onChange(e.target.value)} placeholder="e.g. building-2" />
          </div>
        </Field>
      );
    case "tags":
      return <TagsField label={f.label} hint={f.hint} value={Array.isArray(value) ? value : []} onChange={onChange} />;
    case "list":
      return <ListField field={f} value={Array.isArray(value) ? value : []} onChange={onChange} />;
    default:
      return null;
  }
}

function ListField({ field: f, value, onChange }: { field: FieldDef; value: any[]; onChange: (v: any[]) => void }) {
  const [openIdx, setOpenIdx] = useState<number | null>(null);
  const sub = f.fields || [];
  const title = (item: any, i: number) => {
    const t = f.itemLabel ? item?.[f.itemLabel] : undefined;
    const fallback = sub.find((s) => ["text", "textarea"].includes(s.type)) ; const v = t || (fallback ? item?.[fallback.key] : "");
    return typeof v === "string" && v.trim() ? v.replace(/<[^>]+>/g, "").slice(0, 70) : `Item ${i + 1}`;
  };
  const setItem = (i: number, patch: Record<string, any>) => onChange(value.map((it, idx) => (idx === i ? { ...it, ...patch } : it)));
  return (
    <div className="rounded-md border border-zinc-200 bg-zinc-50/60 p-3">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wide text-zinc-600">{f.label} <span className="font-normal text-zinc-400">({value.length})</span></span>
        <Btn variant="ghost" className="!px-2.5 !py-1 text-xs" onClick={() => { onChange([...value, emptyItem(sub)]); setOpenIdx(value.length); }}><Plus size={13} />Add</Btn>
      </div>
      {f.hint && <p className="mb-2 text-xs text-zinc-500">{f.hint}</p>}
      {value.length > 0 && (
        <SortableList items={value} getId={(_, i) => `item-${i}`} onReorder={(next) => { onChange(next); setOpenIdx(null); }} renderItem={(item, i) => (
          <div>
            <div className="flex items-center justify-between gap-2">
              <button type="button" onClick={() => setOpenIdx(openIdx === i ? null : i)} className="flex min-w-0 flex-1 items-center gap-2 text-left text-sm text-zinc-800">
                <span className="text-xs tabular-nums text-zinc-400">{String(i + 1).padStart(2, "0")}</span>
                <span className="truncate font-medium">{title(item, i)}</span>
                {openIdx === i ? <ChevronUp size={14} className="text-zinc-400" /> : <ChevronDown size={14} className="text-zinc-400" />}
              </button>
              <div className="flex gap-0.5">
                <button type="button" title="Duplicate" onClick={() => onChange([...value.slice(0, i + 1), JSON.parse(JSON.stringify(item)), ...value.slice(i + 1)])} className="rounded p-1.5 text-zinc-500 hover:bg-zinc-100"><Copy size={14} /></button>
                <button type="button" title="Remove" onClick={() => { onChange(value.filter((_, idx) => idx !== i)); setOpenIdx(null); }} className="rounded p-1.5 text-red-700 hover:bg-red-50"><Trash2 size={14} /></button>
              </div>
            </div>
            {openIdx === i && (
              <div className="mt-3 space-y-4 border-t border-zinc-200 pt-3">
                {sub.map((sf) => <FieldControl key={sf.key} field={sf} value={item?.[sf.key]} onChange={(v) => setItem(i, { [sf.key]: v })} />)}
              </div>
            )}
          </div>
        )} />
      )}
    </div>
  );
}

/** Chips input: type and press Enter or comma to add; Backspace removes the last one. */
function TagsField({ label, hint, value, onChange }: { label: string; hint?: string; value: string[]; onChange: (v: string[]) => void }) {
  const [draft, setDraft] = useState("");
  const add = (raw: string) => { const parts = raw.split(",").map((x) => x.trim()).filter(Boolean); if (parts.length) onChange([...value, ...parts.filter((p) => !value.includes(p))]); setDraft(""); };
  return (
    <Field label={label} hint={hint || "Press Enter or comma to add"}>
      <div className="flex min-h-[40px] flex-wrap items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2 py-1.5 focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/10">
        {value.map((t, i) => (
          <span key={t + i} className="inline-flex items-center gap-1 rounded-md bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-700">
            {t}<button type="button" onClick={() => onChange(value.filter((_, j) => j !== i))} className="text-zinc-400 hover:text-zinc-900" aria-label={`Remove ${t}`}>×</button>
          </span>
        ))}
        <input value={draft} onChange={(e) => (e.target.value.includes(",") ? add(e.target.value) : setDraft(e.target.value))}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(draft); } else if (e.key === "Backspace" && !draft && value.length) onChange(value.slice(0, -1)); }}
          onBlur={() => draft && add(draft)} className="min-w-[120px] flex-1 border-0 bg-transparent px-1 py-0.5 text-sm outline-none" />
      </div>
    </Field>
  );
}
