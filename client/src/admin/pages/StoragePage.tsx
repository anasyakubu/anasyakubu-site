import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Zap, CheckCircle2, XCircle, Power, PlugZap } from "lucide-react";
import type { StorageProvider } from "../../lib/types";
import { api, errMsg } from "../../lib/api";
import { PageHeader } from "../components/AdminLayout";
import { Btn, Card, Field, TextInput, Select, Toggle, Badge } from "../components/fields";
import { Modal, ConfirmDelete } from "../components/Modal";

type Driver = StorageProvider["driver"];
interface CfgField { key: string; label: string; hint?: string; secret?: boolean; bool?: boolean; placeholder?: string }
const DRIVERS: Record<Driver, { label: string; blurb: string; fields: CfgField[] }> = {
  local: { label: "Local disk", blurb: "Files are stored on the server's own disk and served from /uploads. Simplest option for cPanel/VPS hosting; not suitable for Vercel/serverless.", fields: [
    { key: "uploadDir", label: "Upload directory", hint: "Absolute or relative to the server folder. Default: ./uploads", placeholder: "./uploads" },
    { key: "publicBaseUrl", label: "Public base URL", hint: "Default: <server url>/uploads", placeholder: "https://api.example.com/uploads" },
  ] },
  ftp: { label: "FTP / FTPS", blurb: "Upload to any FTP host (e.g. your cPanel web hosting) and serve files from a public URL.", fields: [
    { key: "host", label: "Host", placeholder: "ftp.example.com" }, { key: "port", label: "Port", placeholder: "21" },
    { key: "user", label: "Username" }, { key: "password", label: "Password", secret: true },
    { key: "baseDir", label: "Remote directory", hint: "Where files are written", placeholder: "/public_html/uploads" },
    { key: "publicBaseUrl", label: "Public base URL", hint: "URL that maps to the remote directory", placeholder: "https://example.com/uploads" },
    { key: "secure", label: "Use FTPS (TLS)", bool: true }, { key: "rejectUnauthorized", label: "Verify TLS certificate", bool: true },
  ] },
  s3: { label: "S3-compatible", blurb: "Amazon S3, Cloudflare R2, DigitalOcean Spaces, Backblaze B2, Wasabi, MinIO — anything with an S3 API.", fields: [
    { key: "bucket", label: "Bucket" }, { key: "region", label: "Region", placeholder: "us-east-1 (or auto for R2)" },
    { key: "accessKeyId", label: "Access key ID" }, { key: "secretAccessKey", label: "Secret access key", secret: true },
    { key: "endpoint", label: "Custom endpoint", hint: "Leave empty for AWS. R2: https://<account>.r2.cloudflarestorage.com", placeholder: "https://…" },
    { key: "publicBaseUrl", label: "Public base URL", hint: "CDN / public bucket URL. Leave empty to use the bucket's default URL", placeholder: "https://cdn.example.com" },
    { key: "prefix", label: "Key prefix (folder)", placeholder: "anasyakubu" }, { key: "acl", label: "ACL", hint: "e.g. public-read; leave empty for R2/buckets with public access policies" },
    { key: "forcePathStyle", label: "Force path-style URLs (MinIO)", bool: true },
  ] },
  cloudinary: { label: "Cloudinary", blurb: "Managed image hosting with automatic format/quality optimisation and a global CDN.", fields: [
    { key: "cloudName", label: "Cloud name" }, { key: "apiKey", label: "API key" }, { key: "apiSecret", label: "API secret", secret: true },
    { key: "folder", label: "Folder", placeholder: "anasyakubu" },
  ] },
};

const blank = (): Partial<StorageProvider> => ({ name: "", driver: "local", optimizeImages: true, maxImageWidth: 1920, config: {} });

export default function StoragePage() {
  const [items, setItems] = useState<StorageProvider[]>([]);
  const [fallback, setFallback] = useState<{ driver: string; note: string } | null>(null);
  const [editing, setEditing] = useState<Partial<StorageProvider> | null>(null);
  const [del, setDel] = useState<StorageProvider | null>(null);
  const [busy, setBusy] = useState("");
  const [testMsg, setTestMsg] = useState<{ ok: boolean; message: string } | null>(null);
  const load = async () => { try { const r = await api.get("/admin/storage"); setItems(r.data.items); setFallback(r.data.fallback); } catch (e) { toast.error(errMsg(e)); } };
  useEffect(() => { load(); }, []);
  const e = editing;
  const set = (patch: Partial<StorageProvider>) => setEditing((p) => ({ ...p, ...patch }));
  const setCfg = (k: string, v: any) => set({ config: { ...(e?.config || {}), [k]: v } });

  const save = async () => {
    if (!e?.name?.trim()) return toast.error("Give the provider a name");
    setBusy("save");
    try { if (e._id) await api.patch(`/admin/storage/${e._id}`, e); else await api.post("/admin/storage", e); toast.success("Provider saved"); setEditing(null); setTestMsg(null); load(); }
    catch (er) { toast.error(errMsg(er)); } finally { setBusy(""); }
  };
  const test = async (p?: StorageProvider) => {
    const target = p || e; if (!target) return;
    setBusy("test"); setTestMsg(null);
    try {
      const r = await api.post(`/admin/storage/${target._id || "draft"}/test`, { driver: target.driver, config: target.config });
      setTestMsg(r.data); if (p) { load(); toast[r.data.ok ? "success" : "error"](r.data.message); }
    } catch (er) { setTestMsg({ ok: false, message: errMsg(er) }); } finally { setBusy(""); }
  };
  const activate = async (p: StorageProvider) => { setBusy(p._id); try { await api.post(`/admin/storage/${p._id}/activate`); toast.success(`${p.name} is now receiving uploads`); load(); } catch (er) { toast.error(errMsg(er)); } finally { setBusy(""); } };
  const deactivateAll = async () => { try { await api.post("/admin/storage/deactivate-all"); toast.success("No provider active — using .env fallback"); load(); } catch (er) { toast.error(errMsg(er)); } };

  return (
    <div>
      <PageHeader title="Storage" description="Where uploaded images and files are kept. Exactly one provider is active at a time; files already uploaded stay where they are when you switch." actions={<Btn onClick={() => { setEditing(blank()); setTestMsg(null); }}><Plus size={15} />Add provider</Btn>} />
      {fallback && <p className="mb-4 text-sm text-zinc-500">Fallback when nothing is active: <Badge>{fallback.driver}</Badge> {fallback.note}</p>}
      <div className="grid gap-4 md:grid-cols-2">
        {items.map((p) => (
          <Card key={p._id} className={`p-5 ${p.isActive ? "border-primary ring-1 ring-primary/30" : ""}`}>
            <div className="mb-2 flex items-start justify-between gap-2">
              <div><div className="flex items-center gap-2 font-semibold">{p.name}{p.isActive && <Badge tone="green">active</Badge>}</div><div className="text-xs uppercase tracking-wide text-zinc-500">{DRIVERS[p.driver].label}</div></div>
              <div className="flex gap-0.5">
                <button title="Test connection" onClick={() => test(p)} disabled={busy === "test"} className="rounded p-2 text-zinc-500 hover:text-primary"><Zap size={16} /></button>
                <button title="Edit" onClick={() => { setEditing(p); setTestMsg(null); }} className="rounded p-2 text-zinc-500 hover:text-primary"><Pencil size={16} /></button>
                {!p.isActive && <button title="Delete" onClick={() => setDel(p)} className="rounded p-2 text-zinc-500 hover:text-red-700"><Trash2 size={16} /></button>}
              </div>
            </div>
            <div className="mb-3 text-xs text-zinc-500">
              {p.lastTestedAt ? <span className={`inline-flex items-center gap-1 ${p.lastTestOk ? "text-green-700" : "text-red-700"}`}>{p.lastTestOk ? <CheckCircle2 size={13} /> : <XCircle size={13} />}{p.lastTestMessage || (p.lastTestOk ? "Connection OK" : "Failed")} · {new Date(p.lastTestedAt).toLocaleString()}</span> : "Not tested yet"}
              <span className="ml-2">· optimise: {p.optimizeImages ? `on, max ${p.maxImageWidth}px` : "off"}</span>
            </div>
            {p.isActive ? <Btn variant="ghost" onClick={deactivateAll}><Power size={14} />Deactivate</Btn> : <Btn onClick={() => activate(p)} disabled={busy === p._id}><PlugZap size={14} />{busy === p._id ? "Testing & activating…" : "Activate"}</Btn>}
          </Card>
        ))}
        {items.length === 0 && <Card className="p-8 text-sm text-zinc-500 md:col-span-2">No providers configured. Add one to store uploads on FTP, S3/R2, Cloudinary or local disk.</Card>}
      </div>

      <Modal open={!!e} onClose={() => setEditing(null)} title={e?._id ? "Edit storage provider" : "Add storage provider"} footer={<><Btn variant="ghost" onClick={() => test()} disabled={busy === "test"}><Zap size={14} />{busy === "test" ? "Testing…" : "Test connection"}</Btn><Btn variant="ghost" onClick={() => setEditing(null)}>Cancel</Btn><Btn onClick={save} disabled={busy === "save"}>{busy === "save" ? "Saving…" : "Save"}</Btn></>}>
        {e && (
          <div className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Name" hint="For your reference"><TextInput value={e.name || ""} onChange={(ev) => set({ name: ev.target.value })} placeholder="e.g. Cloudflare R2 (production)" /></Field>
              <Field label="Driver"><Select value={e.driver} disabled={!!e._id} onChange={(ev) => set({ driver: ev.target.value as Driver, config: {} })}>{(Object.keys(DRIVERS) as Driver[]).map((d) => <option key={d} value={d}>{DRIVERS[d].label}</option>)}</Select></Field>
            </div>
            <p className="rounded-md bg-zinc-50 p-3 text-sm text-zinc-600">{DRIVERS[e.driver as Driver].blurb}</p>
            <div className="grid gap-4 md:grid-cols-2">
              {DRIVERS[e.driver as Driver].fields.map((f) => f.bool ? (
                <div key={f.key} className="pt-5"><Toggle checked={!!e.config?.[f.key]} onChange={(v) => setCfg(f.key, v)} label={f.label} /></div>
              ) : (
                <Field key={f.key} label={f.label} hint={f.secret && e._id ? "Leave the dots unchanged to keep the saved secret" : f.hint}>
                  <TextInput type={f.secret ? "password" : "text"} value={e.config?.[f.key] ?? ""} onChange={(ev) => setCfg(f.key, ev.target.value)} placeholder={f.placeholder} autoComplete="off" />
                </Field>
              ))}
            </div>
            <div className="grid gap-4 border-t border-zinc-200 pt-4 md:grid-cols-2">
              <div className="pt-5"><Toggle checked={!!e.optimizeImages} onChange={(v) => set({ optimizeImages: v })} label="Optimise images on upload (resize + compress)" /></div>
              <Field label="Max image width (px)"><TextInput type="number" value={e.maxImageWidth ?? 1920} onChange={(ev) => set({ maxImageWidth: Number(ev.target.value) })} /></Field>
            </div>
            {testMsg && <p className={`flex items-center gap-2 rounded-md p-3 text-sm ${testMsg.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-800"}`}>{testMsg.ok ? <CheckCircle2 size={16} /> : <XCircle size={16} />}{testMsg.message}</p>}
          </div>
        )}
      </Modal>
      <ConfirmDelete open={!!del} onClose={() => setDel(null)} what="storage provider" onConfirm={async () => { try { await api.delete(`/admin/storage/${del!._id}`); load(); } catch (er) { toast.error(errMsg(er)); } }} />
    </div>
  );
}
