import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Copy, Home, ExternalLink, Eye, EyeOff, Layers } from "lucide-react";
import type { Page } from "../../lib/types";
import { api } from "../../lib/api";
import { slugify, pagePath } from "../../lib/utils";
import { useCrud, errMsg } from "../components/useCrud";
import { PageHeader } from "../components/AdminLayout";
import { Btn, Card, Field, TextInput, Select, Badge } from "../components/fields";
import { Modal, ConfirmDelete } from "../components/Modal";
import { SortableList } from "../components/SortableList";
import { getSectionDef, newSectionId } from "../../content/sections";
import { usePagesCtx } from "../../content/PagesContext";

type Row = Page & { _id: string };

/** Starter layouts offered when creating a page. */
const TEMPLATES: Record<string, { label: string; types: string[] }> = {
  blank: { label: "Blank — page header only", types: ["pageHero"] },
  story: { label: "Story — header, image + text, big statement, call to action", types: ["pageHero", "split", "statement", "cta"] },
  showcase: { label: "Showcase — header, projects, GitHub activity, call to action", types: ["pageHero", "projects", "github", "cta"] },
  cv: { label: "CV — header, experience, tech stack, numbers", types: ["pageHero", "experience", "techStack", "stats"] },
  offer: { label: "Offer — header, services, process, FAQ, booking", types: ["pageHero", "services", "process", "faq", "booking"] },
  info: { label: "Information — header, text", types: ["pageHero", "richText"] },
};

export default function PagesManager() {
  const crud = useCrud<Row>("/admin/pages");
  const pagesCtx = usePagesCtx();
  const navigate = useNavigate();
  const [creating, setCreating] = useState<{ title: string; slug: string; template: string; slugTouched: boolean } | null>(null);
  const [del, setDel] = useState<Row | null>(null);
  const [busy, setBusy] = useState(false);
  const items = [...crud.items].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  const after = () => pagesCtx.clear();

  const create = async () => {
    if (!creating?.title.trim()) return toast.error("Give the page a title");
    const slug = slugify(creating.slug || creating.title);
    if (!slug) return toast.error("The address needs at least one letter or number");
    setBusy(true);
    try {
      const sections = TEMPLATES[creating.template].types.map((type) => {
        const def = getSectionDef(type)!;
        const data = JSON.parse(JSON.stringify(def.defaults));
        if (type === "pageHero") data.title = creating.title;
        return { id: newSectionId(), type, hidden: false, data };
      });
      const created = await crud.create({ title: creating.title.trim(), slug, isHome: false, isPublished: false, seo: { title: creating.title.trim(), description: "", image: "" }, sections } as Partial<Row>);
      toast.success("Page created — it's a draft until you publish it");
      setCreating(null); after();
      if (created?._id) navigate(`/admin/pages/${created._id}`);
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };

  const duplicate = async (p: Row) => {
    try {
      const r = await api.post(`/admin/pages/${p._id}/duplicate`);
      await crud.reload(); after();
      toast.success(`Copied "${p.title}"`);
      if (r.data?._id) navigate(`/admin/pages/${r.data._id}`);
    } catch (e) { toast.error(errMsg(e)); }
  };

  const togglePublish = async (p: Row) => {
    if (p.isHome && p.isPublished) return toast.error("The home page must stay published");
    try { await crud.update(p._id, { isPublished: !p.isPublished }); after(); } catch (e) { toast.error(errMsg(e)); }
  };

  const makeHome = async (p: Row) => {
    try { await crud.update(p._id, { isHome: true, isPublished: true }); after(); toast.success(`"${p.title}" is now the home page`); } catch (e) { toast.error(errMsg(e)); }
  };

  const reorder = async (next: Row[]) => {
    crud.setItems(next.map((n, i) => ({ ...n, order: i })));
    try { await crud.reorder(next.map((n) => n._id)); } catch (e) { toast.error(errMsg(e)); }
  };

  return (
    <div>
      <PageHeader
        title="Pages & Sections"
        description="Every page of the website. Open a page to add, reorder, hide or edit its sections."
        actions={<Btn onClick={() => setCreating({ title: "", slug: "", template: "story", slugTouched: false })}><Plus size={15} />New page</Btn>}
      />
      {crud.error && <p className="mb-3 text-sm text-red-700">{crud.error}</p>}
      {crud.loading && !items.length ? <Card className="p-10 text-center text-sm text-zinc-500">Loading pages…</Card> : items.length === 0 ? (
        <Card className="p-10 text-center text-sm text-zinc-500">No pages yet. Run the seed script on the server, or create your first page.</Card>
      ) : (
        <SortableList items={items} getId={(p) => p._id} onReorder={reorder} renderItem={(p) => (
          <div className="flex flex-wrap items-center gap-3">
            <Link to={`/admin/pages/${p._id}`} className="group min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium text-zinc-900 group-hover:text-primary">{p.title}</span>
                {p.isHome && <Badge tone="primary">home</Badge>}
                {!p.isPublished && <Badge tone="amber">draft</Badge>}
              </div>
              <div className="flex items-center gap-2 text-xs text-zinc-500">
                <span className="font-mono">{pagePath(p)}</span>
                <span className="inline-flex items-center gap-1"><Layers size={12} />{p.sections?.length ?? 0} sections</span>
                {p.updatedAt && <span>· edited {new Date(p.updatedAt).toLocaleDateString()}</span>}
              </div>
            </Link>
            <div className="flex items-center gap-0.5">
              <Link to={`/admin/pages/${p._id}`} title="Edit" className="rounded p-2 text-zinc-500 hover:text-primary"><Pencil size={16} /></Link>
              <button title={p.isPublished ? "Unpublish" : "Publish"} onClick={() => togglePublish(p)} className="rounded p-2 text-zinc-500 hover:text-zinc-800">{p.isPublished ? <Eye size={16} /> : <EyeOff size={16} />}</button>
              {!p.isHome && <button title="Make this the home page" onClick={() => makeHome(p)} className="rounded p-2 text-zinc-500 hover:text-primary"><Home size={16} /></button>}
              <button title="Duplicate" onClick={() => duplicate(p)} className="rounded p-2 text-zinc-500 hover:text-zinc-800"><Copy size={16} /></button>
              <a title="Open on the site" href={pagePath(p)} target="_blank" rel="noreferrer" className="rounded p-2 text-zinc-500 hover:text-zinc-800"><ExternalLink size={16} /></a>
              {!p.isHome && <button title="Delete" onClick={() => setDel(p)} className="rounded p-2 text-zinc-500 hover:text-red-700"><Trash2 size={16} /></button>}
            </div>
          </div>
        )} />
      )}
      <p className="mt-4 text-xs text-zinc-500">Drag pages to set their order in lists. To show a page in the header or footer, add it under <Link to="/admin/navigation" className="font-semibold text-primary">Menus</Link>.</p>

      <Modal open={!!creating} onClose={() => setCreating(null)} title="New page"
        footer={<><Btn variant="ghost" onClick={() => setCreating(null)}>Cancel</Btn><Btn onClick={create} disabled={busy}>{busy ? "Creating…" : "Create page"}</Btn></>}>
        {creating && (
          <div className="space-y-4">
            <Field label="Title"><TextInput autoFocus value={creating.title} onChange={(e) => setCreating({ ...creating, title: e.target.value, slug: creating.slugTouched ? creating.slug : slugify(e.target.value) })} placeholder="e.g. Weddings & Events" /></Field>
            <Field label="Web address" hint={`The page will live at /${slugify(creating.slug) || "…"}`}>
              <TextInput value={creating.slug} onChange={(e) => setCreating({ ...creating, slug: e.target.value, slugTouched: true })} className="font-mono" />
            </Field>
            <Field label="Start from" hint="You can add, remove and reorder sections afterwards.">
              <Select value={creating.template} onChange={(e) => setCreating({ ...creating, template: e.target.value })}>
                {Object.entries(TEMPLATES).map(([k, t]) => <option key={k} value={k}>{t.label}</option>)}
              </Select>
            </Field>
          </div>
        )}
      </Modal>
      <ConfirmDelete open={!!del} onClose={() => setDel(null)} what="page" onConfirm={async () => { try { await crud.remove(del!._id); after(); toast.success("Page deleted"); } catch (e) { toast.error(errMsg(e)); } }} />
    </div>
  );
}
