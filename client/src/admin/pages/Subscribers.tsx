import { useState } from "react";
import { toast } from "sonner";
import { Copy, Download, Mail, Search, Trash2 } from "lucide-react";
import { errMsg } from "../../lib/api";
import type { Subscriber } from "../../lib/types";
import { PageHeader } from "../components/AdminLayout";
import { Badge, Btn, Card, Empty, Stat, TextInput } from "../components/fields";
import { ConfirmDelete } from "../components/Modal";
import { useCrud } from "../components/useCrud";
import { downloadCsv, timeAgo } from "../components/charts";

export default function Subscribers() {
  const crud = useCrud<Subscriber>("/admin/subscribers");
  const [del, setDel] = useState<Subscriber | null>(null);
  const active = crud.items.filter((s) => s.status === "active");
  const month = crud.items.filter((s) => Date.now() - Date.parse(s.createdAt) < 30 * 86400000).length;
  return (
    <div>
      <PageHeader eyebrow="Inbox" title="Subscribers" description="People who joined your newsletter from the website."
        actions={<>
          <Btn variant="ghost" onClick={() => { navigator.clipboard?.writeText(active.map((s) => s.email).join(", ")); toast.success(`${active.length} emails copied`); }}><Copy size={15} />Copy emails</Btn>
          <Btn variant="ghost" onClick={() => downloadCsv("/admin/subscribers/export.csv", "subscribers.csv").catch((e) => toast.error(errMsg(e)))}><Download size={15} />Export CSV</Btn>
        </>} />
      <div className="mb-4 grid grid-cols-2 gap-4 lg:grid-cols-3">
        <Stat label="Active subscribers" value={active.length} /><Stat label="Joined in the last 30 days" value={month} /><Stat label="Unsubscribed" value={crud.items.length - active.length} />
      </div>
      <Card className="overflow-hidden">
        <div className="border-b border-zinc-100 p-3"><label className="relative block sm:w-72"><Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" /><TextInput className="!pl-9" placeholder="Search emails…" value={crud.search} onChange={(e) => crud.setSearch(e.target.value)} /></label></div>
        {!crud.items.length ? <Empty icon={<Mail size={20} />} title={crud.loading ? "Loading…" : "No subscribers yet"} text="The newsletter box in the footer and the Newsletter section collect emails here." /> : (
          <table className="w-full text-left text-[13px]">
            <thead className="bg-zinc-50 text-[11px] uppercase tracking-wider text-zinc-400"><tr><th className="px-5 py-2.5">Email</th><th className="px-5 py-2.5">Status</th><th className="hidden px-5 py-2.5 sm:table-cell">Source</th><th className="px-5 py-2.5">Joined</th><th /></tr></thead>
            <tbody className="divide-y divide-zinc-100">
              {crud.items.map((s) => (
                <tr key={s._id} className="hover:bg-zinc-50/60">
                  <td className="px-5 py-3 font-medium text-zinc-800"><a href={`mailto:${s.email}`} className="hover:text-primary">{s.email}</a></td>
                  <td className="px-5 py-3"><Badge tone={s.status === "active" ? "green" : "slate"}>{s.status}</Badge></td>
                  <td className="hidden px-5 py-3 capitalize text-zinc-500 sm:table-cell">{s.source}</td>
                  <td className="px-5 py-3 text-zinc-500">{timeAgo(s.createdAt)}</td>
                  <td className="px-5 py-3 text-right"><button onClick={() => setDel(s)} className="rounded-lg p-1.5 text-zinc-400 hover:bg-red-50 hover:text-red-600" title="Remove"><Trash2 size={14} /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
      <ConfirmDelete open={!!del} onClose={() => setDel(null)} what="subscriber" onConfirm={async () => { try { await crud.remove(del!._id); } catch (e) { toast.error(errMsg(e)); } }} />
    </div>
  );
}
