"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { apiFetch } from "@/lib/api-client";
import type { PageMeta, Paginated } from "@/types";

/** Daftar "muat lebih banyak" (server-side pagination) untuk Executive View. */
export function useExecutiveList<T>(
  endpoint: string,
  params: Record<string, string>,
  pageSize = 10,
) {
  const [items, setItems] = useState<T[]>([]);
  const [meta, setMeta] = useState<PageMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const ctrl = useRef<AbortController | null>(null);
  const key = JSON.stringify(params);

  const build = useCallback(
    (page: number) => {
      const p = new URLSearchParams();
      for (const [k, v] of Object.entries(
        JSON.parse(key) as Record<string, string>,
      ))
        if (v) p.set(k, v);
      p.set("page", String(page));
      p.set("pageSize", String(pageSize));
      return `${endpoint}?${p}`;
    },
    [endpoint, key, pageSize],
  );

  useEffect(() => {
    ctrl.current?.abort();
    const c = new AbortController();
    ctrl.current = c;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true);
    setError(null);
    apiFetch<Paginated<T>>(build(1), { signal: c.signal })
      .then((r) => {
        setItems(r.data);
        setMeta(r.meta);
        setLoading(false);
      })
      .catch((e) => {
        if (e?.name === "AbortError") return;
        setError(e?.message ?? "Gagal memuat data.");
        setLoading(false);
      });
    return () => c.abort();
  }, [build, tick]);

  const loadMore = useCallback(async () => {
    if (!meta || meta.page >= meta.totalPages || loadingMore) return;
    setLoadingMore(true);
    try {
      const r = await apiFetch<Paginated<T>>(build(meta.page + 1));
      setItems((prev) => [...prev, ...r.data]);
      setMeta(r.meta);
    } catch (e) {
      setError((e as Error).message ?? "Gagal memuat data.");
    } finally {
      setLoadingMore(false);
    }
  }, [meta, loadingMore, build]);

  return {
    items,
    meta,
    loading,
    loadingMore,
    error,
    loadMore,
    reload: () => setTick((t) => t + 1),
    hasMore: !!meta && meta.page < meta.totalPages,
  };
}
