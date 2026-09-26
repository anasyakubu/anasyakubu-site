import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus, Pencil } from "lucide-react";
import type { AdminUserRow } from "../../lib/types";
import { api, errMsg } from "../../lib/api";
import { useAdminAuth } from "../components/auth";
import { PageHeader } from "../components/AdminLayout";
import { Btn, Card, Field, TextInput, Select, Toggle, Badge } from "../components/fields";
import { Modal } from "../components/Modal";

type Row = AdminUserRow & { password?: string };

/** Body sent to POST/PATCH /admin/users. */
type UserPayload = {
  name?: string;
  email?: string;
  role?: Row["role"];
  isActive?: boolean;
  password?: string;
};

export default function AdminUsers() {
  const { user: me } = useAdminAuth();
  const [items, setItems] = useState<AdminUserRow[]>([]);
  const [editing, setEditing] = useState<Partial<Row> | null>(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const r = await api.get("/admin/users");
      setItems(r.data);
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  // Initial fetch. setState happens inside a .then() callback (i.e. after
  // the effect has already returned), so it is never synchronous. The
  // cancelled flag prevents state updates after unmount.
  useEffect(() => {
    let cancelled = false;
    api
      .get("/admin/users")
      .then((r) => {
        if (!cancelled) setItems(r.data);
      })
      .catch((err) => {
        if (!cancelled) toast.error(errMsg(err));
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const e = editing;
  const set = (patch: Partial<Row>) => setEditing((p) => ({ ...p, ...patch }));

  const save = async () => {
    if (!e) return;
    setBusy(true);
    try {
      const body: UserPayload = {
        name: e.name,
        email: e.email,
        role: e.role,
        isActive: e.isActive,
      };
      if (e.password) body.password = e.password;
      if (e._id) await api.patch(`/admin/users/${e._id}`, body);
      else await api.post("/admin/users", body);
      toast.success("User saved");
      setEditing(null);
      load();
    } catch (er) {
      toast.error(errMsg(er));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Admin Users"
        description="Editors can manage content; superadmins can also manage storage and users."
        actions={
          <Btn
            onClick={() =>
              setEditing({ name: "", email: "", role: "editor", isActive: true, password: "" })
            }
          >
            <Plus size={15} />Add user
          </Btn>
        }
      />
      <Card className="overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-zinc-50 text-left text-xs uppercase tracking-wide text-zinc-500">
            <tr>
              <th className="px-4 py-2">Name</th>
              <th className="px-4 py-2">Email</th>
              <th className="px-4 py-2">Role</th>
              <th className="px-4 py-2">Status</th>
              <th className="px-4 py-2" />
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {items.map((u) => (
              <tr key={u._id}>
                <td className="px-4 py-3 font-medium">
                  {u.name}
                  {u._id === me?.id && (
                    <span className="ml-2 text-xs text-zinc-400">(you)</span>
                  )}
                </td>
                <td className="px-4 py-3">{u.email}</td>
                <td className="px-4 py-3">
                  <Badge tone={u.role === "superadmin" ? "primary" : "slate"}>
                    {u.role}
                  </Badge>
                </td>
                <td className="px-4 py-3">
                  <Badge tone={u.isActive ? "green" : "amber"}>
                    {u.isActive ? "active" : "disabled"}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    onClick={() => setEditing({ ...u, password: "" })}
                    className="rounded p-2 text-zinc-500 hover:text-primary"
                  >
                    <Pencil size={16} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <Modal
        open={!!e}
        onClose={() => setEditing(null)}
        title={e?._id ? "Edit user" : "Add user"}
        footer={
          <>
            <Btn variant="ghost" onClick={() => setEditing(null)}>
              Cancel
            </Btn>
            <Btn onClick={save} disabled={busy}>
              {busy ? "Saving…" : "Save"}
            </Btn>
          </>
        }
      >
        {e && (
          <div className="space-y-4">
            <Field label="Name">
              <TextInput value={e.name || ""} onChange={(ev) => set({ name: ev.target.value })} />
            </Field>
            <Field label="Email">
              <TextInput
                type="email"
                value={e.email || ""}
                onChange={(ev) => set({ email: ev.target.value })}
              />
            </Field>
            <Field
              label={e._id ? "New password (leave blank to keep)" : "Password"}
              hint="At least 8 characters"
            >
              <TextInput
                type="password"
                autoComplete="new-password"
                value={e.password || ""}
                onChange={(ev) => set({ password: ev.target.value })}
              />
            </Field>
            <Field label="Role">
              <Select
                value={e.role}
                onChange={(ev) => set({ role: ev.target.value as Row["role"] })}
              >
                <option value="editor">Editor</option>
                <option value="superadmin">Superadmin</option>
              </Select>
            </Field>
            {e._id && e._id !== me?.id && (
              <Toggle
                checked={!!e.isActive}
                onChange={(v) => set({ isActive: v })}
                label="Account active"
              />
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}