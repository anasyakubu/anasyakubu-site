import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Eye, EyeOff } from "lucide-react";
import type { NavItem, Page } from "../../lib/types";
import { useCrud, errMsg } from "../components/useCrud";
import { useNav } from "../../hooks/useNav";
import { PageHeader } from "../components/AdminLayout";
import { Btn, Card, Field, TextInput, Toggle, Badge } from "../components/fields";
import { Modal, ConfirmDelete } from "../components/Modal";
import { SortableList } from "../components/SortableList";
import { cx, pagePath } from "../../lib/utils";
import { api } from "../../lib/api";

const MENUS: { id: NavItem["menu"]; label: string; hint: string }[] = [
  { id: "header", label: "Main menu", hint: "Top navigation bar. Items can have a dropdown of child links." },
  { id: "footerUseful", label: "Footer — first column", hint: "First footer link column (title set in Design & Settings → Footer)." },
  { id: "footerResources", label: "Footer — second column", hint: "Second footer link column." },
];

export default function NavManager() {
  const crud = useCrud<NavItem>("/admin/nav");
  const nav = useNav();
  const [menu, setMenu] = useState<NavItem["menu"]>("header");
  const [editing, setEditing] = useState<Partial<NavItem> | null>(null);
  const [del, setDel] = useState<NavItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [pages, setPages] = useState<string[]>(["/", "/book"]);
  useEffect(() => { api.get<{ items: Page[] }>("/admin/pages?limit=100").then((r) => setPages(["/book", "/services", "/work", "/writing", "/blog", ...(r.data.items || []).map(pagePath)])).catch(() => {}); }, []);
  const items = crud.items.filter((i) => i.menu === menu).sort((a, b) => a.order - b.order);
  const e = editing;
  const set = (patch: Partial<NavItem>) => setEditing((prev) => ({ ...prev, ...patch }));
  const after = () => nav.reload?.();
  const save = async () => {
    if (!e?.label?.trim()) return toast.error("Label is required");
    setBusy(true);
    try { if (e._id) await crud.update(e._id, e); else await crud.create({ ...e, menu }); after(); toast.success("Menu saved"); setEditing(null); }
    catch (er) { toast.error(errMsg(er)); } finally { setBusy(false); }
  };
  const reorder = async (next: NavItem[]) => {
    const others = crud.items.filter((i) => i.menu !== menu); crud.setItems([...others, ...next.map((n, i) => ({ ...n, order: i }))]);
    try { await crud.reorder(next.map((n) => n._id)); after(); } catch (er) { toast.error(errMsg(er)); }
  };
  const setChild = (i: number, patch: Partial<{ label: string; href: string }>) => set({ children: (e?.children || []).map((c, idx) => (idx === i ? { ...c, ...patch } : c)) });
  return (
    <div>
      <PageHeader title="Navigation" description="Links in the header and footer. Pages don't appear in menus until you add them here." actions={<Btn onClick={() => setEditing({ label: "", href: "/", children: [], isVisible: true })}><Plus size={15} />Add link</Btn>} />
      <div className="mb-4 flex flex-wrap gap-2">{MENUS.map((m) => <button key={m.id} onClick={() => setMenu(m.id)} className={cx("rounded-md px-4 py-2 text-sm font-semibold", menu === m.id ? "bg-primary text-white" : "bg-white text-zinc-700 border border-zinc-200 hover:border-primary")}>{m.label}</button>)}</div>
      <p className="mb-4 text-sm text-zinc-500">{MENUS.find((m) => m.id === menu)?.hint}</p>
      {crud.error && <p className="mb-3 text-sm text-red-700">{crud.error}</p>}
      {items.length === 0 ? <Card className="p-10 text-center text-sm text-zinc-500">No links in this menu yet.</Card> : (
        <SortableList items={items} getId={(n) => n._id} onReorder={reorder} renderItem={(n) => (
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2"><span className="font-medium">{n.label}</span>{!n.isVisible && <Badge tone="amber">hidden</Badge>}{n.children?.length > 0 && <Badge>{n.children.length} dropdown links</Badge>}</div>
              <div className="text-xs text-zinc-500">{n.href}{n.children?.length > 0 && ` · ${n.children.map((c) => c.label).join(", ")}`}</div>
            </div>
            <div className="flex items-center gap-0.5">
              <button title={n.isVisible ? "Hide" : "Show"} onClick={async () => { try { await crud.update(n._id, { isVisible: !n.isVisible }); after(); } catch (er) { toast.error(errMsg(er)); } }} className="rounded p-2 text-zinc-500 hover:text-zinc-800">{n.isVisible ? <Eye size={16} /> : <EyeOff size={16} />}</button>
              <button title="Edit" onClick={() => setEditing(n)} className="rounded p-2 text-zinc-500 hover:text-primary"><Pencil size={16} /></button>
              <button title="Delete" onClick={() => setDel(n)} className="rounded p-2 text-zinc-500 hover:text-red-700"><Trash2 size={16} /></button>
            </div>
          </div>
        )} />
      )}
      <Modal open={!!e} onClose={() => setEditing(null)} title={e?._id ? "Edit link" : "Add link"} footer={<><Btn variant="ghost" onClick={() => setEditing(null)}>Cancel</Btn><Btn onClick={save} disabled={busy}>{busy ? "Saving…" : "Save"}</Btn></>}>
        {e && (
          <div className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Label"><TextInput value={e.label || ""} onChange={(ev) => set({ label: ev.target.value })} /></Field>
              <Field label="Link" hint="A page (pick from the list), /work/…, /services/…, /writing/…, /book?type=intro or a full URL"><TextInput list="nav-pages" value={e.href || ""} onChange={(ev) => set({ href: ev.target.value })} /><datalist id="nav-pages">{pages.map((p) => <option key={p} value={p} />)}</datalist></Field>
            </div>
            {menu === "header" && (
              <div className="rounded-md border border-zinc-200 bg-zinc-50/60 p-3">
                <div className="mb-2 flex items-center justify-between"><span className="text-xs font-semibold uppercase tracking-wide text-zinc-600">Dropdown links</span><Btn variant="ghost" className="!px-2.5 !py-1 text-xs" onClick={() => set({ children: [...(e.children || []), { label: "", href: "/" }] })}><Plus size={13} />Add</Btn></div>
                <div className="space-y-2">{(e.children || []).map((c, i) => (
                  <div key={i} className="flex gap-2"><TextInput placeholder="Label" value={c.label} onChange={(ev) => setChild(i, { label: ev.target.value })} /><TextInput placeholder="/link" value={c.href} onChange={(ev) => setChild(i, { href: ev.target.value })} /><button onClick={() => set({ children: (e.children || []).filter((_, idx) => idx !== i) })} className="rounded p-2 text-red-700 hover:bg-red-50"><Trash2 size={15} /></button></div>
                ))}</div>
              </div>
            )}
            <Toggle checked={e.isVisible !== false} onChange={(v) => set({ isVisible: v })} label="Visible" />
          </div>
        )}
      </Modal>
      <ConfirmDelete open={!!del} onClose={() => setDel(null)} what="link" onConfirm={async () => { try { await crud.remove(del!._id); after(); } catch (er) { toast.error(errMsg(er)); } }} />
    </div>
  );
}
