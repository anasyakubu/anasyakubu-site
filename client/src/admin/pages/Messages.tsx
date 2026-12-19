import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Archive, Download, Inbox, Mail, MailOpen, Phone, Reply, Search, Trash2, Building2, Wallet } from "lucide-react";
import { api, errMsg } from "../../lib/api";
import type { Message } from "../../lib/types";
import { cx, telHref } from "../../lib/utils";
import { PageHeader } from "../components/AdminLayout";
import { Badge, Btn, Card, Empty, TextInput } from "../components/fields";
import { ConfirmDelete } from "../components/Modal";
import { useCrud } from "../components/useCrud";
import { downloadCsv, timeAgo } from "../components/charts";

export default function Messages() {
  const crud = useCrud<Message>("/admin/messages");
  const [tab, setTab] = useState<"all" | "new" | "responded">("all");
  const [sel, setSel] = useState<Message | null>(null);
  const [del, setDel] = useState<Message | null>(null);
  const list = crud.items.filter((m) => tab === "all" || m.status === tab);

  const open = async (m: Message) => {
    setSel(m);
    if (m.status === "new") { try { await api.patch(`/admin/messages/${m._id}`, { status: "read" }); crud.setItems(crud.items.map((x) => x._id === m._id ? { ...x, status: "read" } : x)); } catch { /* ignore */ } }
  };
  useEffect(() => { const id = new URLSearchParams(window.location.search).get("open"); if (id && !sel) { const m = crud.items.find((x) => x._id === id); if (m) open(m); } // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [crud.items]);
  const setStatus = async (m: Message, status: Message["status"]) => { try { await crud.update(m._id, { status }); setSel({ ...m, status }); } catch (e) { toast.error(errMsg(e)); } };

  return (
    <div>
      <PageHeader eyebrow="Inbox" title="Messages" description="Everything sent through the contact form." actions={<Btn variant="ghost" onClick={() => downloadCsv("/admin/messages/export.csv", "messages.csv").catch((e) => toast.error(errMsg(e)))}><Download size={15} />Export CSV</Btn>} />
      <div className="grid gap-4 lg:grid-cols-[380px_1fr]">
        <Card className="flex max-h-[calc(100vh-190px)] min-h-[420px] flex-col overflow-hidden">
          <div className="space-y-3 border-b border-zinc-100 p-3">
            <label className="relative block"><Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" /><TextInput className="!pl-9" placeholder="Search…" value={crud.search} onChange={(e) => crud.setSearch(e.target.value)} /></label>
            <div className="flex rounded-lg bg-zinc-100 p-1">{([["all", "All"], ["new", "Unread"], ["responded", "Replied"]] as const).map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={cx("flex-1 rounded-md py-1 text-xs font-semibold", tab === k ? "bg-white text-zinc-950 shadow-sm" : "text-zinc-500")}>{l}</button>)}</div>
          </div>
          <ul className="flex-1 divide-y divide-zinc-100 overflow-y-auto">
            {list.map((m) => (
              <li key={m._id}><button onClick={() => open(m)} className={cx("w-full px-4 py-3 text-left transition", sel?._id === m._id ? "bg-zinc-100/80" : "hover:bg-zinc-50")}>
                <span className="flex items-center gap-2"><span className={cx("truncate text-sm", m.status === "new" ? "font-bold text-zinc-950" : "font-medium text-zinc-700")}>{m.name}</span>{m.status === "new" && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />}<span className="ml-auto shrink-0 text-[11px] text-zinc-400">{timeAgo(m.createdAt)}</span></span>
                <span className="mt-0.5 block truncate text-xs font-medium text-zinc-600">{m.subject}</span>
                <span className="block truncate text-xs text-zinc-400">{m.message}</span>
              </button></li>
            ))}
            {!list.length && <li><Empty icon={<Inbox size={20} />} title={crud.loading ? "Loading…" : "No messages"} /></li>}
          </ul>
        </Card>
        <Card className="min-h-[420px]">
          {!sel ? <Empty icon={<Mail size={20} />} title="Select a message" text="Pick a message on the left to read it." /> : (
            <div className="flex h-full flex-col">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-100 p-6">
                <div><div className="flex items-center gap-2"><h2 className="font-heading text-lg tracking-[-.025em] text-zinc-950">{sel.subject || "Message"}</h2>{sel.status === "responded" && <Badge tone="green">replied</Badge>}</div><p className="mt-1 text-sm text-zinc-500">From <strong className="text-zinc-800">{sel.name}</strong> · {new Date(sel.createdAt).toLocaleString()}</p></div>
                <div className="flex gap-1.5">
                  <a href={`mailto:${sel.email}?subject=${encodeURIComponent(`Re: ${sel.subject}`)}`} onClick={() => setStatus(sel, "responded")} className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-950 px-3.5 py-2 text-[13px] font-semibold text-white hover:bg-zinc-800"><Reply size={15} />Reply</a>
                  <Btn variant="ghost" title={sel.status === "new" ? "Mark as read" : "Mark as unread"} onClick={() => setStatus(sel, sel.status === "new" ? "read" : "new")}>{sel.status === "new" ? <MailOpen size={15} /> : <Mail size={15} />}</Btn>
                  <Btn variant="ghost" title="Mark as replied" onClick={() => setStatus(sel, "responded")}><Archive size={15} /></Btn>
                  <Btn variant="ghost" title="Delete" onClick={() => setDel(sel)}><Trash2 size={15} /></Btn>
                </div>
              </div>
              <div className="flex flex-wrap gap-x-6 gap-y-2 border-b border-zinc-100 px-6 py-3 text-[13px] text-zinc-600">
                <a href={`mailto:${sel.email}`} className="inline-flex items-center gap-1.5 hover:text-primary"><Mail size={14} className="text-zinc-400" />{sel.email}</a>
                {sel.phone && <a href={telHref(sel.phone)} className="inline-flex items-center gap-1.5 hover:text-primary"><Phone size={14} className="text-zinc-400" />{sel.phone}</a>}
                {sel.company && <span className="inline-flex items-center gap-1.5"><Building2 size={14} className="text-zinc-400" />{sel.company}</span>}
                {sel.budget && <span className="inline-flex items-center gap-1.5"><Wallet size={14} className="text-zinc-400" />{sel.budget}</span>}
              </div>
              <p className="flex-1 whitespace-pre-wrap p-6 text-[15px] leading-relaxed text-zinc-700">{sel.message}</p>
            </div>
          )}
        </Card>
      </div>
      <ConfirmDelete open={!!del} onClose={() => setDel(null)} what="message" onConfirm={async () => { try { await crud.remove(del!._id); setSel(null); } catch (e) { toast.error(errMsg(e)); } }} />
    </div>
  );
}
