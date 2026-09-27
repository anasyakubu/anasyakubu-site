import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { ExternalLink } from "lucide-react";
import { api, assetUrl, errMsg } from "../../lib/api";
import { PageHeader } from "../components/AdminLayout";
import { Card, Field, Select } from "../components/fields";
import { CoverStudio, defaultsFor } from "../cover/CoverStudio";

type Item = { _id: string; title: string; slug: string; coverImage?: string; order?: number; [k: string]: any };

/**
 * Admin → Cover Studio: pick a project or a post, design its cover, and save it
 * (uploaded to the media library / S3 and set as that item's cover in one click).
 */
export default function CoverStudioPage() {
  const [projects, setProjects] = useState<Item[]>([]);
  const [posts, setPosts] = useState<Item[]>([]);
  const [target, setTarget] = useState("none");
  useEffect(() => {
    api.get<{ items: Item[] }>("/admin/projects?limit=500").then((r) => setProjects([...r.data.items].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)))).catch(() => {});
    api.get<{ items: Item[] }>("/admin/posts?limit=500").then((r) => setPosts(r.data.items)).catch(() => {});
  }, []);
  const [kind, id] = target.split(":");
  const list = kind === "projects" ? projects : kind === "posts" ? posts : [];
  const item = list.find((x) => x._id === id) || null;
  const index = kind === "projects" && item ? projects.indexOf(item) : undefined;
  const initial = useMemo(() => (item ? defaultsFor(kind, item, index) : {}), [item, kind, index]);

  const onSaved = async (url: string) => {
    if (!item) return;
    try {
      await api.patch(`/admin/${kind}/${item._id}`, { coverImage: url });
      const up = (xs: Item[]) => xs.map((x) => (x._id === item._id ? { ...x, coverImage: url } : x));
      kind === "projects" ? setProjects(up) : setPosts(up);
      toast.success(`Cover set on “${item.title}”`);
    } catch (e) { toast.error(errMsg(e)); }
  };

  return (
    <div>
      <PageHeader eyebrow="Content" title="Cover Studio" description="Design poster-style covers in the site's look for any project or post. Saving uploads the image to your media library (S3) and sets it as that item's cover." />
      <Card className="mb-6 p-5">
        <div className="grid items-end gap-4 md:grid-cols-[minmax(0,1fr)_auto]">
          <Field label="Design a cover for" hint="Choose “Nothing — just the image” to make a cover and download it or keep it in Media.">
            <Select value={target} onChange={(e) => setTarget(e.target.value)}>
              <option value="none">Nothing — just the image</option>
              {projects.length > 0 && <optgroup label="Projects">{projects.map((p) => <option key={p._id} value={`projects:${p._id}`}>{p.title}</option>)}</optgroup>}
              {posts.length > 0 && <optgroup label="Writing">{posts.map((p) => <option key={p._id} value={`posts:${p._id}`}>{p.title}</option>)}</optgroup>}
            </Select>
          </Field>
          {item && (
            <div className="flex items-center gap-3">
              {item.coverImage ? <img src={assetUrl(item.coverImage)} alt="" className="h-14 w-24 rounded-md border border-zinc-300 object-cover" /> : <span className="flex h-14 w-24 items-center justify-center rounded-md border border-dashed border-zinc-300 text-[10px] text-zinc-400">No cover</span>}
              <div className="text-xs text-zinc-500"><p className="font-semibold text-zinc-700">Current cover</p><Link to={`/admin/${kind}/${item._id}`} className="inline-flex items-center gap-1 hover:text-zinc-900">Open in editor<ExternalLink size={11} /></Link></div>
            </div>
          )}
        </div>
      </Card>
      <Card className="p-5 sm:p-6">
        <CoverStudio inline initial={initial} fileName={item?.slug || "cover"}
          saveLabel={item ? "Save & set as cover" : "Save to media"}
          onSaved={item ? onSaved : async () => { /* saved to media only */ }} />
      </Card>
    </div>
  );
}
