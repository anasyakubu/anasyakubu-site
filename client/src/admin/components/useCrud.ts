import { useCallback, useEffect, useState } from "react";
import { api, errMsg } from "../../lib/api";
export { errMsg };

export function useCrud<T extends { _id: string }>(endpoint: string) {
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const reload = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const res = await api.get(`${endpoint}?limit=500${search ? `&search=${encodeURIComponent(search)}` : ""}`);
      setItems(res.data.items ?? res.data);
    } catch (e) { setError(errMsg(e)); }
    finally { setLoading(false); }
  }, [endpoint, search]);

  useEffect(() => { reload(); }, [reload]);

  const create = async (body: Partial<T>) => { const r = await api.post(endpoint, body); await reload(); return r.data; };
  const update = async (id: string, body: Partial<T>) => { const r = await api.patch(`${endpoint}/${id}`, body); await reload(); return r.data; };
  const remove = async (id: string) => { await api.delete(`${endpoint}/${id}`); await reload(); };
  const reorder = async (ids: string[]) => { await api.patch(`${endpoint}/reorder`, { ids }); };

  return { items, setItems, loading, error, reload, create, update, remove, reorder, search, setSearch };
}
