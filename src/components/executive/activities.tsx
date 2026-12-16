"use client";

import { FileText, Inbox, ListChecks, Pencil, Plus } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useExecutiveList } from "@/hooks/use-executive-list";
import type { ActivityItem } from "@/types";
import { ListState } from "./bits";
import type { DetailRef, Period } from "./lists";

const MODULE = {
  "action-tracker": {
    label: "Action Tracker",
    icon: ListChecks,
    ref: "action",
  },
  ams: { label: "Dokumen AMS", icon: FileText, ref: "ams" },
  incoming: { label: "Dokumen Masuk", icon: Inbox, ref: "incoming" },
} as const;
const TITLE = {
  "action-tracker": {
    created: "Action Tracker baru",
    updated: "Action Tracker diperbarui",
  },
  ams: { created: "Dokumen AMS baru", updated: "Dokumen AMS diperbarui" },
  incoming: {
    created: "Dokumen Masuk baru",
    updated: "Dokumen Masuk diperbarui",
  },
} as const;
const dtf = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

export function ActivityRow({
  a,
  onOpen,
}: {
  a: ActivityItem;
  onOpen: (r: DetailRef) => void;
}) {
  const m = MODULE[a.module];
  const Icon = a.kind === "created" ? Plus : Pencil;
  return (
    <li>
      <button
        type="button"
        onClick={() => onOpen({ module: m.ref, id: a.id })}
        className="flex min-h-14 w-full items-start gap-3 rounded-lg px-1 py-3 text-left hover:bg-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
          <Icon className="size-4" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-1.5">
            <span className="text-sm font-medium">
              {TITLE[a.module][a.kind]}
            </span>
            <Badge variant="outline">{m.label}</Badge>
          </span>
          <span className="block truncate text-sm text-muted-foreground">
            <span className="font-mono text-xs">{a.title}</span> ·{" "}
            {a.description}
          </span>
          <span className="block text-xs text-muted-foreground">
            {dtf.format(new Date(a.at))} WIB
          </span>
        </span>
      </button>
    </li>
  );
}

export function ActivityFeed({
  period,
  onOpen,
}: {
  period: Period;
  onOpen: (r: DetailRef) => void;
}) {
  const list = useExecutiveList<ActivityItem>(
    "/api/executive/activities",
    { from: period.from, to: period.to },
    20,
  );
  return (
    <ListState
      loading={list.loading}
      error={list.error}
      empty={list.items.length === 0}
      onRetry={list.reload}
    >
      <ul className="divide-y rounded-xl border bg-card px-3">
        {list.items.map((a) => (
          <ActivityRow
            key={`${a.module}-${a.id}-${a.at}`}
            a={a}
            onOpen={onOpen}
          />
        ))}
      </ul>
      {list.hasMore && (
        <div className="flex justify-center pt-3">
          <Button
            variant="outline"
            className="h-11 min-w-48"
            onClick={list.loadMore}
            disabled={list.loadingMore}
          >
            {list.loadingMore ? "Memuat..." : "Muat lebih banyak"}
          </Button>
        </div>
      )}
    </ListState>
  );
}
