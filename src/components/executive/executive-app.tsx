"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Activity,
  Bell,
  ClipboardList,
  FileText,
  Inbox,
  LayoutDashboard,
  ListChecks,
  RefreshCw,
  type LucideIcon,
} from "lucide-react";

import {
  PeriodFilter,
  type PeriodValue,
} from "@/components/dashboard/period-filter";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api-client";
import { resolveRange } from "@/lib/date-range";
import { cn } from "@/lib/utils";
import type { DashboardData } from "@/types";
import { ActivityFeed, ActivityRow } from "./activities";
import { DetailSheet } from "./detail-sheet";
import { ActionList, AmsList, IncomingList, type DetailRef } from "./lists";
import { Summary, SummarySkeleton } from "./summary";

const TABS = [
  "ringkasan",
  "action",
  "ams",
  "masuk",
  "aktivitas",
  "notifikasi",
] as const;
type Tab = (typeof TABS)[number];
const NAV: { tab: Tab; label: string; short: string; icon: LucideIcon }[] = [
  {
    tab: "ringkasan",
    label: "Ringkasan",
    short: "Ringkasan",
    icon: LayoutDashboard,
  },
  { tab: "action", label: "Action Tracker", short: "Action", icon: ListChecks },
  { tab: "ams", label: "Dokumen AMS", short: "AMS", icon: FileText },
  { tab: "masuk", label: "Dokumen Masuk", short: "Masuk", icon: Inbox },
  {
    tab: "aktivitas",
    label: "Aktivitas Terbaru",
    short: "Aktivitas",
    icon: Activity,
  },
];
const MODULE_PARAM = { action: "at", ams: "ams", incoming: "inc" } as const;
const FROM_PARAM: Record<string, DetailRef["module"]> = {
  at: "action",
  ams: "ams",
  inc: "incoming",
};
const hm = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});
const OBJECT_ID = /^[a-f\d]{24}$/i;

export function ExecutiveApp({ filesEnabled }: { filesEnabled: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();

  const tabParam = sp.get("tab") as Tab | null;
  const tab: Tab = tabParam && TABS.includes(tabParam) ? tabParam : "ringkasan";
  const detail = useMemo<DetailRef | null>(() => {
    const [m, id] = (sp.get("detail") ?? "").split(":");
    return FROM_PARAM[m] && OBJECT_ID.test(id ?? "")
      ? { module: FROM_PARAM[m], id }
      : null;
  }, [sp]);

  const go = useCallback(
    (next: { tab?: Tab; detail?: DetailRef | null }) => {
      const p = new URLSearchParams(sp.toString());
      if (next.tab) p.set("tab", next.tab);
      if (next.detail === null) p.delete("detail");
      else if (next.detail)
        p.set(
          "detail",
          `${MODULE_PARAM[next.detail.module]}:${next.detail.id}`,
        );
      const qs = p.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [sp, router, pathname],
  );

  const [period, setPeriod] = useState<PeriodValue>({
    key: "year",
    from: "",
    to: "",
  });
  const resolved = useMemo(() => {
    try {
      const r = resolveRange(
        period.key,
        period.key === "custom"
          ? { from: period.from, to: period.to }
          : undefined,
      );
      return { from: r.from, to: r.to };
    } catch {
      return { from: "", to: "" };
    }
  }, [period]);

  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const lastLoad = useRef(0);

  useEffect(() => {
    if (!resolved.from) return;
    const c = new AbortController();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true);
    setError(null);
    const qs = new URLSearchParams({ range: period.key });
    if (period.key === "custom") {
      qs.set("from", period.from);
      qs.set("to", period.to);
    }
    apiFetch<{ data: DashboardData }>(`/api/executive/dashboard?${qs}`, {
      signal: c.signal,
    })
      .then((r) => {
        setData(r.data);
        setUpdatedAt(new Date(r.data.generatedAt));
        lastLoad.current = Date.now();
        setLoading(false);
      })
      .catch((e) => {
        if (e?.name === "AbortError") return;
        setError(e?.message ?? "Gagal memuat data.");
        setLoading(false);
      });
    return () => c.abort();
  }, [period, resolved.from, tick]);

  // Muat ulang saat halaman dibuka kembali (tanpa polling), maksimal sekali per 60 detik.
  const [listKey, setListKey] = useState(0);
  useEffect(() => {
    const onVisible = () => {
      if (
        document.visibilityState === "visible" &&
        Date.now() - lastLoad.current > 60_000
      ) {
        setTick((t) => t + 1);
        setListKey((k) => k + 1);
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  const refresh = () => {
    setTick((t) => t + 1);
    setListKey((k) => k + 1);
  };
  const openDetail = (r: DetailRef) => go({ detail: r });
  const showFilter = tab !== "notifikasi";

  return (
    <div className="min-h-dvh bg-background lg:pl-64">
      {/* Sidebar desktop */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-primary text-primary-foreground lg:flex">
        <div className="flex items-center gap-3 px-5 py-5">
          <div className="flex size-9 items-center justify-center rounded-lg bg-white/15">
            <ClipboardList className="size-5" />
          </div>
          <div className="leading-tight">
            <p className="text-sm font-semibold">Secretary Monitoring</p>
            <p className="text-xs text-primary-foreground/70">Executive View</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1 px-3" aria-label="Navigasi utama">
          {NAV.map(({ tab: t, label, icon: Icon }) => (
            <button
              key={t}
              type="button"
              aria-current={tab === t ? "page" : undefined}
              onClick={() => go({ tab: t, detail: null })}
              className={cn(
                "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors",
                tab === t
                  ? "bg-white/15 font-medium"
                  : "text-primary-foreground/80 hover:bg-white/10",
              )}
            >
              <Icon className="size-4" aria-hidden /> {label}
            </button>
          ))}
        </nav>
        <p className="px-5 py-4 text-xs text-primary-foreground/60">
          Tampilan hanya-baca.
        </p>
      </aside>

      {/* Header */}
      <header className="sticky top-0 z-20 border-b bg-card/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4">
          <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground lg:hidden">
            <ClipboardList className="size-4" />
          </div>
          <div className="min-w-0 flex-1 leading-tight">
            <h1 className="truncate text-sm font-semibold text-primary">
              Secretary Monitoring
            </h1>
            <p className="truncate text-[11px] text-muted-foreground">
              {updatedAt
                ? `Diperbarui ${hm.format(updatedAt)} WIB`
                : "Memuat..."}
            </p>
          </div>
          <Badge variant="blue" className="hidden sm:inline-flex">
            Executive View
          </Badge>
          <Button
            variant="ghost"
            size="icon"
            className="size-10"
            onClick={refresh}
            aria-label="Muat ulang data"
            disabled={loading}
          >
            <RefreshCw className={cn("size-4", loading && "animate-spin")} />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="size-10"
            onClick={() => go({ tab: "notifikasi", detail: null })}
            aria-label="Notifikasi"
          >
            <Bell className="size-4" />
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-5 px-4 pb-28 pt-5 lg:pb-10">
        {showFilter && (
          <PeriodFilter
            value={period}
            onChange={setPeriod}
            resolved={resolved.from ? resolved : undefined}
          />
        )}

        {tab === "ringkasan" && (
          <>
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
              >
                {error}{" "}
                <button className="font-medium underline" onClick={refresh}>
                  Coba lagi
                </button>
              </div>
            )}
            {!data && !error && <SummarySkeleton />}
            {data && (
              <div
                className={cn(
                  "space-y-6 transition-opacity",
                  loading && "opacity-60",
                )}
              >
                <Summary
                  data={data}
                  onGo={(t) =>
                    go({ tab: t === "incoming" ? "masuk" : t, detail: null })
                  }
                />
                <section className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-primary">
                      Aktivitas Terbaru
                    </h2>
                    <Button
                      variant="link"
                      className="h-auto p-0 text-sm"
                      onClick={() => go({ tab: "aktivitas" })}
                    >
                      Lihat semua
                    </Button>
                  </div>
                  {data.activities.length === 0 ? (
                    <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
                      Belum ada aktivitas pada periode ini.
                    </p>
                  ) : (
                    <ul className="divide-y rounded-xl border bg-card px-3">
                      {data.activities.slice(0, 5).map((a) => (
                        <ActivityRow
                          key={`${a.module}-${a.id}-${a.at}`}
                          a={a}
                          onOpen={openDetail}
                        />
                      ))}
                    </ul>
                  )}
                </section>
              </div>
            )}
          </>
        )}

        {tab === "action" && (
          <ActionList key={listKey} period={resolved} onOpen={openDetail} />
        )}
        {tab === "ams" && (
          <AmsList key={listKey} period={resolved} onOpen={openDetail} />
        )}
        {tab === "masuk" && (
          <IncomingList key={listKey} period={resolved} onOpen={openDetail} />
        )}
        {tab === "aktivitas" && (
          <ActivityFeed key={listKey} period={resolved} onOpen={openDetail} />
        )}
        {tab === "notifikasi" && (
          <div className="rounded-xl border bg-card p-6 text-center text-sm text-muted-foreground">
            <Bell className="mx-auto mb-2 size-6" aria-hidden />
            Pusat notifikasi dan pengaturan notifikasi akan tersedia pada tahap
            berikutnya.
          </div>
        )}
      </main>

      {/* Bottom navigation (smartphone/tablet) */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t bg-card pb-[env(safe-area-inset-bottom)] lg:hidden"
        aria-label="Navigasi utama"
      >
        <ul className="mx-auto grid max-w-xl grid-cols-5">
          {NAV.map(({ tab: t, short, icon: Icon }) => (
            <li key={t}>
              <button
                type="button"
                aria-current={tab === t ? "page" : undefined}
                onClick={() => go({ tab: t, detail: null })}
                className={cn(
                  "flex min-h-14 w-full flex-col items-center justify-center gap-0.5 text-[11px]",
                  tab === t
                    ? "font-semibold text-primary"
                    : "text-muted-foreground",
                )}
              >
                <Icon className="size-5" aria-hidden />
                {short}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <DetailSheet
        detail={detail}
        onClose={() => go({ detail: null })}
        filesEnabled={filesEnabled}
      />
    </div>
  );
}
