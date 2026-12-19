/**
 * Public data for services, projects and posts. Results are
 * cached for the visit; if the API can't be reached, the built-in content is
 * used so the site still works.
 */
import { useEffect, useState } from "react";
import { api } from "../lib/api";
import type { Post, Project, Service } from "../lib/types";
import { DEFAULT_POSTS, DEFAULT_PROJECTS, DEFAULT_SERVICES } from "./defaultData";
import { snap } from "./snapshot";

type ListKey = "services" | "projects";
type ItemOf<K extends ListKey> = K extends "services" ? Service : Project;

const FALLBACK: Record<ListKey, unknown[]> = { services: DEFAULT_SERVICES, projects: DEFAULT_PROJECTS };
const listCache = new Map<string, unknown[]>();
const inflight = new Map<string, Promise<unknown[]>>();

function fetchList(key: ListKey): Promise<unknown[]> {
  if (listCache.has(key)) return Promise.resolve(listCache.get(key)!);
  if (!inflight.has(key)) {
    inflight.set(key, api.get<unknown[]>(`/${key}`)
      .then((r) => (Array.isArray(r.data) ? r.data : []))
      .catch(() => FALLBACK[key])
      .then((items) => { listCache.set(key, items); inflight.delete(key); return items; }));
  }
  return inflight.get(key)!;
}

export function useList<K extends ListKey>(key: K) {
  const [items, setItems] = useState<ItemOf<K>[] | null>(() => (listCache.get(key) as ItemOf<K>[]) || (snap<ItemOf<K>[]>(`list:${key}`) ?? null));
  useEffect(() => { let alive = true; fetchList(key).then((x) => alive && setItems(x as ItemOf<K>[])); return () => { alive = false; }; }, [key]);
  return items;
}

/** One service / product / project by slug. */
export function useEntry<K extends ListKey>(key: K, slug: string) {
  const [state, setState] = useState<{ item: ItemOf<K> | null; status: "loading" | "ready" | "missing"; slug?: string }>(() => {
    const pre = snap<ItemOf<K>>(`entry:${key}/${slug}`);
    return pre === undefined ? { item: null, status: "loading" } : { item: pre, status: pre ? "ready" : "missing", slug };
  });
  useEffect(() => {
    let alive = true;
    // Keep prerendered content on screen while it is refreshed; only show loading when the slug changes.
    setState((s) => (s.slug === slug && s.status !== "loading" ? s : { item: null, status: "loading" }));
    api.get<ItemOf<K>>(`/${key}/${encodeURIComponent(slug)}`)
      .then((r) => alive && setState({ item: r.data, status: "ready", slug }))
      .catch((e) => {
        if (!alive) return;
        if (e?.response?.status === 404) return setState({ item: null, status: "missing", slug });
        const hit = (FALLBACK[key] as { slug: string }[]).find((x) => x.slug === slug) as ItemOf<K> | undefined;
        setState({ item: hit || null, status: hit ? "ready" : "missing", slug });
      });
    return () => { alive = false; };
  }, [key, slug]);
  return state;
}

export interface PostQuery { type?: string; category?: string; q?: string; page?: number; limit?: number; featured?: boolean }
export interface PostPage { items: Post[]; total: number; page: number; pages: number; categories: string[] }

export function filterOffline(q: PostQuery): PostPage {
  let items = DEFAULT_POSTS.filter((p) => p.status === "published");
  if (q.type && q.type !== "all") items = items.filter((p) => p.type === q.type);
  if (q.category) items = items.filter((p) => p.category === q.category);
  if (q.q) { const s = q.q.toLowerCase(); items = items.filter((p) => `${p.title} ${p.excerpt} ${p.tags.join(" ")}`.toLowerCase().includes(s)); }
  items.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  const limit = q.limit || 9, page = q.page || 1;
  return { items: items.slice((page - 1) * limit, page * limit), total: items.length, page, pages: Math.max(1, Math.ceil(items.length / limit)), categories: [...new Set(DEFAULT_POSTS.map((p) => p.category))] };
}

export function usePosts(q: PostQuery) {
  const key = JSON.stringify(q);
  const [data, setData] = useState<PostPage | null>(() => snap<PostPage>(`posts:${key}`) ?? null);
  useEffect(() => {
    let alive = true;
    const params: Record<string, string> = {};
    Object.entries(q).forEach(([k, v]) => { if (v !== undefined && v !== "" && v !== "all") params[k] = String(v); });
    api.get<PostPage>("/posts", { params })
      .then((r) => alive && setData(r.data))
      .catch(() => alive && setData(filterOffline(q)));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return data;
}

export function usePost(slug: string) {
  const [state, setState] = useState<{ post: Post | null; related: Post[]; status: "loading" | "ready" | "missing"; slug?: string }>(() => {
    const pre = snap<{ post: Post; related: Post[] }>(`post:${slug}`);
    return pre === undefined ? { post: null, related: [], status: "loading" } : { post: pre?.post || null, related: pre?.related || [], status: pre ? "ready" : "missing", slug };
  });
  useEffect(() => {
    let alive = true;
    setState((s) => (s.slug === slug && s.status !== "loading" ? s : { post: null, related: [], status: "loading" }));
    api.get<{ post: Post; related: Post[] }>(`/posts/${encodeURIComponent(slug)}`)
      .then((r) => alive && setState({ post: r.data.post, related: r.data.related || [], status: "ready", slug }))
      .catch((e) => {
        if (!alive) return;
        if (e?.response?.status === 404) return setState({ post: null, related: [], status: "missing", slug });
        const post = DEFAULT_POSTS.find((p) => p.slug === slug) || null;
        setState({ post, related: DEFAULT_POSTS.filter((p) => p.slug !== slug).slice(0, 3), status: post ? "ready" : "missing", slug });
      });
    return () => { alive = false; };
  }, [slug]);
  return state;
}

export const readingMinutes = (html: string) => Math.max(1, Math.round(String(html || "").replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length / 220));
export const fmtDate = (d?: string) => { const t = Date.parse(d || ""); return Number.isNaN(t) ? "" : new Date(t).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }); };
