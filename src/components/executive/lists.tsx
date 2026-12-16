"use client";

import { useEffect, useState, type ReactNode } from "react";
import { ChevronRight, Search, SlidersHorizontal } from "lucide-react";

import {
  ActionStatusBadge,
  DocStatusBadge,
  OverdueBadge,
  PriorityBadge,
} from "@/components/shared/badges";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  ACTION_STATUSES,
  AMS_DOC_TYPES,
  DEPARTMENTS,
  DOC_STATUSES,
  INCOMING_DOC_TYPES,
  PRIORITIES,
} from "@/lib/constants";
import { formatDateID } from "@/lib/date";
import { useExecutiveList } from "@/hooks/use-executive-list";
import type {
  ActionTrackerDto,
  AmsDocumentDto,
  IncomingDocumentDto,
} from "@/types";
import { FileChip, ListState, Meta, ProgressBar } from "./bits";

export type Period = { from: string; to: string };
export type DetailRef = { module: "action" | "ams" | "incoming"; id: string };

function useDebounced<T>(v: T, ms = 350) {
  const [d, setD] = useState(v);
  useEffect(() => {
    const t = setTimeout(() => setD(v), ms);
    return () => clearTimeout(t);
  }, [v, ms]);
  return d;
}

function Sel({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: readonly string[] | { value: string; label: string }[];
}) {
  return (
    <Select
      className="h-10 w-full lg:w-auto"
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="">{label}</option>
      {options.map((o) => {
        const v = typeof o === "string" ? o : o.value;
        return (
          <option key={v} value={v}>
            {typeof o === "string" ? o : o.label}
          </option>
        );
      })}
    </Select>
  );
}

function FilterBar({
  q,
  setQ,
  placeholder,
  active,
  onReset,
  children,
}: {
  q: string;
  setQ: (v: string) => void;
  placeholder: string;
  active: number;
  onReset: () => void;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            className="h-10 pl-9"
            aria-label="Pencarian"
            placeholder={placeholder}
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <Button
          type="button"
          variant="outline"
          className="h-10 lg:hidden"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          <SlidersHorizontal className="size-4" /> Filter
          {active > 0 && ` (${active})`}
        </Button>
      </div>
      <div
        className={`${open ? "grid" : "hidden"} grid-cols-2 gap-2 lg:flex lg:flex-wrap`}
      >
        {children}
        {(active > 0 || q) && (
          <Button
            type="button"
            variant="ghost"
            className="col-span-2 h-10 lg:col-span-1"
            onClick={onReset}
          >
            Reset
          </Button>
        )}
      </div>
    </div>
  );
}

function MoreButton({
  hasMore,
  loading,
  onClick,
  shown,
  total,
}: {
  hasMore: boolean;
  loading: boolean;
  onClick: () => void;
  shown: number;
  total: number;
}) {
  return (
    <div className="flex flex-col items-center gap-2 pt-2">
      <p className="text-xs text-muted-foreground">
        Menampilkan {shown} dari {total} data
      </p>
      {hasMore && (
        <Button
          variant="outline"
          className="h-11 min-w-48"
          onClick={onClick}
          disabled={loading}
        >
          {loading ? "Memuat..." : "Muat lebih banyak"}
        </Button>
      )}
    </div>
  );
}

type Col<T> = { head: string; cell: (r: T) => ReactNode; className?: string };
function DesktopTable<T extends { id: string }>({
  rows,
  cols,
  onOpen,
}: {
  rows: T[];
  cols: Col<T>[];
  onOpen: (id: string) => void;
}) {
  return (
    <div className="hidden overflow-hidden rounded-xl border bg-card lg:block">
      <table className="w-full table-fixed text-sm">
        <thead className="bg-muted/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
          <tr>
            {cols.map((c) => (
              <th
                key={c.head}
                className={`px-3 py-2.5 font-medium ${c.className ?? ""}`}
              >
                {c.head}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y">
          {rows.map((r) => (
            <tr
              key={r.id}
              tabIndex={0}
              role="button"
              aria-label="Lihat detail"
              className="cursor-pointer align-top hover:bg-accent/50 focus-visible:bg-accent/50 focus-visible:outline-none"
              onClick={() => onOpen(r.id)}
              onKeyDown={(e) =>
                (e.key === "Enter" || e.key === " ") && onOpen(r.id)
              }
            >
              {cols.map((c) => (
                <td key={c.head} className={`px-3 py-3 ${c.className ?? ""}`}>
                  {c.cell(r)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CardShell({
  children,
  onOpen,
}: {
  children: ReactNode;
  onOpen: () => void;
}) {
  return (
    <article className="flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-xs">
      {children}
      <Button
        variant="outline"
        className="h-11 w-full justify-between"
        onClick={onOpen}
      >
        Lihat Detail <ChevronRight className="size-4" />
      </Button>
    </article>
  );
}

const clamp2 = "line-clamp-2 break-words";

// ---------------- Action Tracker ----------------
const AT_SORTS = [
  { value: "deadline:asc", label: "Deadline terdekat" },
  { value: "deadline:desc", label: "Deadline terjauh" },
  { value: "lastUpdated:desc", label: "Terakhir diperbarui" },
];

export function ActionList({
  period,
  onOpen,
}: {
  period: Period;
  onOpen: (r: DetailRef) => void;
}) {
  const [q, setQ] = useState("");
  const [f, setF] = useState({
    department: "",
    status: "",
    priority: "",
    overdue: "",
    sort: "deadline:asc",
  });
  const set = (k: keyof typeof f) => (v: string) =>
    setF((p) => ({ ...p, [k]: v }));
  const [sort, order] = f.sort.split(":");
  const list = useExecutiveList<ActionTrackerDto>(
    "/api/executive/action-trackers",
    {
      q: useDebounced(q).trim(),
      department: f.department,
      status: f.status,
      priority: f.priority,
      overdue: f.overdue,
      sort,
      order,
      meetingFrom: period.from,
      meetingTo: period.to,
    },
  );
  const active = [f.department, f.status, f.priority, f.overdue].filter(
    Boolean,
  ).length;
  const open = (id: string) => onOpen({ module: "action", id });

  return (
    <div className="space-y-3">
      <FilterBar
        q={q}
        setQ={setQ}
        placeholder="Cari nomor, agenda, action item, PIC"
        active={active}
        onReset={() => {
          setQ("");
          setF((p) => ({
            ...p,
            department: "",
            status: "",
            priority: "",
            overdue: "",
          }));
        }}
      >
        <Sel
          label="Semua Divisi"
          value={f.department}
          onChange={set("department")}
          options={DEPARTMENTS}
        />
        <Sel
          label="Semua Status"
          value={f.status}
          onChange={set("status")}
          options={ACTION_STATUSES}
        />
        <Sel
          label="Semua Prioritas"
          value={f.priority}
          onChange={set("priority")}
          options={PRIORITIES}
        />
        <Sel
          label="Semua (termasuk tepat waktu)"
          value={f.overdue}
          onChange={set("overdue")}
          options={[{ value: "true", label: "Hanya Overdue" }]}
        />
        <Select
          className="h-10 w-full lg:w-auto"
          aria-label="Urutkan"
          value={f.sort}
          onChange={(e) => set("sort")(e.target.value)}
        >
          {AT_SORTS.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </Select>
      </FilterBar>
      <ListState
        loading={list.loading}
        error={list.error}
        empty={list.items.length === 0}
        onRetry={list.reload}
      >
        <div className="grid gap-3 md:grid-cols-2 lg:hidden">
          {list.items.map((r) => (
            <CardShell key={r.id} onOpen={() => open(r.id)}>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono text-xs text-muted-foreground">
                  {r.number}
                </span>
                <PriorityBadge value={r.priority} />
                {r.isOverdue && <OverdueBadge />}
                <span className="ml-auto">
                  <ActionStatusBadge value={r.status} />
                </span>
              </div>
              <div>
                <h3 className={`font-semibold leading-snug ${clamp2}`}>
                  {r.agenda}
                </h3>
                <p className={`mt-1 text-sm text-muted-foreground ${clamp2}`}>
                  {r.actionItem}
                </p>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <Meta label="PIC">{r.pic}</Meta>
                <Meta label="Divisi">{r.department}</Meta>
                <Meta label="Deadline">{formatDateID(r.deadline)}</Meta>
              </div>
              <ProgressBar value={r.progress} />
            </CardShell>
          ))}
        </div>
        <DesktopTable
          rows={list.items}
          onOpen={open}
          cols={[
            {
              head: "No.",
              cell: (r) => (
                <span className="font-mono text-xs">{r.number}</span>
              ),
              className: "w-24",
            },
            {
              head: "Agenda / Action Item",
              cell: (r) => (
                <>
                  <p className="font-medium">{r.agenda}</p>
                  <p className={`text-muted-foreground ${clamp2}`}>
                    {r.actionItem}
                  </p>
                </>
              ),
              className: "w-[28%]",
            },
            { head: "PIC", cell: (r) => r.pic, className: "w-24" },
            { head: "Divisi", cell: (r) => r.department, className: "w-24" },
            {
              head: "Prioritas",
              cell: (r) => <PriorityBadge value={r.priority} />,
              className: "w-24",
            },
            {
              head: "Deadline",
              cell: (r) => (
                <>
                  {formatDateID(r.deadline)} {r.isOverdue && <OverdueBadge />}
                </>
              ),
              className: "w-32",
            },
            {
              head: "Status",
              cell: (r) => <ActionStatusBadge value={r.status} />,
              className: "w-28",
            },
            {
              head: "Progress",
              cell: (r) => <ProgressBar value={r.progress} />,
              className: "w-32",
            },
          ]}
        />
        <MoreButton
          hasMore={list.hasMore}
          loading={list.loadingMore}
          onClick={list.loadMore}
          shown={list.items.length}
          total={list.meta?.total ?? 0}
        />
      </ListState>
    </div>
  );
}

// ---------------- Dokumen AMS ----------------
export function AmsList({
  period,
  onOpen,
}: {
  period: Period;
  onOpen: (r: DetailRef) => void;
}) {
  const [q, setQ] = useState("");
  const [f, setF] = useState({
    documentType: "",
    priority: "",
    status: "",
    followUpStatus: "",
    overdue: "",
  });
  const set = (k: keyof typeof f) => (v: string) =>
    setF((p) => ({ ...p, [k]: v }));
  const list = useExecutiveList<AmsDocumentDto>(
    "/api/executive/ams-documents",
    {
      q: useDebounced(q).trim(),
      ...f,
      receivedFrom: period.from,
      receivedTo: period.to,
    },
  );
  const active = Object.values(f).filter(Boolean).length;
  const open = (id: string) => onOpen({ module: "ams", id });

  return (
    <div className="space-y-3">
      <FilterBar
        q={q}
        setQ={setQ}
        placeholder="Cari nomor dokumen, pengirim, tujuan"
        active={active}
        onReset={() => {
          setQ("");
          setF({
            documentType: "",
            priority: "",
            status: "",
            followUpStatus: "",
            overdue: "",
          });
        }}
      >
        <Sel
          label="Semua Jenis"
          value={f.documentType}
          onChange={set("documentType")}
          options={AMS_DOC_TYPES}
        />
        <Sel
          label="Semua Prioritas"
          value={f.priority}
          onChange={set("priority")}
          options={PRIORITIES}
        />
        <Sel
          label="Semua Status"
          value={f.status}
          onChange={set("status")}
          options={DOC_STATUSES}
        />
        <Sel
          label="Semua Tindak Lanjut"
          value={f.followUpStatus}
          onChange={set("followUpStatus")}
          options={DOC_STATUSES}
        />
        <Sel
          label="Semua (termasuk tepat waktu)"
          value={f.overdue}
          onChange={set("overdue")}
          options={[{ value: "true", label: "Hanya Overdue" }]}
        />
      </FilterBar>
      <ListState
        loading={list.loading}
        error={list.error}
        empty={list.items.length === 0}
        onRetry={list.reload}
      >
        <div className="grid gap-3 md:grid-cols-2 lg:hidden">
          {list.items.map((r) => (
            <CardShell key={r.id} onOpen={() => open(r.id)}>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono text-xs text-muted-foreground">
                  {r.documentNumber}
                </span>
                <PriorityBadge value={r.priority} />
                {r.isOverdue && <OverdueBadge />}
                <span className="ml-auto">
                  <DocStatusBadge value={r.status} />
                </span>
              </div>
              <div>
                <h3 className="font-semibold">{r.documentType}</h3>
                <p className="mt-0.5 break-all text-sm text-muted-foreground">
                  Dari {r.sender || "-"}
                </p>
                <p className={`text-sm text-muted-foreground ${clamp2}`}>
                  Untuk {r.recipient || "-"}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Meta label="Tanggal Terima">
                  {formatDateID(r.receivedDate)}
                </Meta>
                <Meta label="Posisi">{r.position}</Meta>
                <Meta label="Tindak Lanjut">
                  {r.needsFollowUp ? (
                    <DocStatusBadge value={r.followUpStatus} />
                  ) : (
                    "Tidak ada"
                  )}
                </Meta>
                <Meta label="Due Date">
                  {r.followUpDueDate ? formatDateID(r.followUpDueDate) : ""}
                </Meta>
              </div>
              <FileChip has={!!r.file} />
            </CardShell>
          ))}
        </div>
        <DesktopTable
          rows={list.items}
          onOpen={open}
          cols={[
            {
              head: "Nomor",
              cell: (r) => (
                <span className="font-mono text-xs">{r.documentNumber}</span>
              ),
              className: "w-28",
            },
            {
              head: "Terima",
              cell: (r) => formatDateID(r.receivedDate),
              className: "w-28",
            },
            { head: "Jenis", cell: (r) => r.documentType, className: "w-28" },
            {
              head: "Prioritas",
              cell: (r) => <PriorityBadge value={r.priority} />,
              className: "w-24",
            },
            {
              head: "Pengirim → Tujuan",
              cell: (r) => (
                <>
                  <p className="break-all">{r.sender || "-"}</p>
                  <p className={`break-all text-muted-foreground ${clamp2}`}>
                    {r.recipient}
                  </p>
                </>
              ),
              className: "w-[22%]",
            },
            { head: "Posisi", cell: (r) => r.position || "-" },
            {
              head: "Status",
              cell: (r) => <DocStatusBadge value={r.status} />,
              className: "w-28",
            },
            {
              head: "Tindak Lanjut",
              cell: (r) =>
                r.needsFollowUp ? (
                  <>
                    <DocStatusBadge value={r.followUpStatus} />
                    <p className="mt-1 text-xs text-muted-foreground">
                      {r.followUpDueDate && formatDateID(r.followUpDueDate)}{" "}
                      {r.isOverdue && <OverdueBadge />}
                    </p>
                  </>
                ) : (
                  "-"
                ),
              className: "w-36",
            },
            {
              head: "Scan",
              cell: (r) => <FileChip has={!!r.file} />,
              className: "w-32",
            },
          ]}
        />
        <MoreButton
          hasMore={list.hasMore}
          loading={list.loadingMore}
          onClick={list.loadMore}
          shown={list.items.length}
          total={list.meta?.total ?? 0}
        />
      </ListState>
    </div>
  );
}

// ---------------- Dokumen Masuk ----------------
export function IncomingList({
  period,
  onOpen,
}: {
  period: Period;
  onOpen: (r: DetailRef) => void;
}) {
  const [q, setQ] = useState("");
  const [f, setF] = useState({ documentType: "", priority: "", status: "" });
  const set = (k: keyof typeof f) => (v: string) =>
    setF((p) => ({ ...p, [k]: v }));
  const list = useExecutiveList<IncomingDocumentDto>(
    "/api/executive/incoming-documents",
    {
      q: useDebounced(q).trim(),
      ...f,
      receivedFrom: period.from,
      receivedTo: period.to,
    },
  );
  const active = Object.values(f).filter(Boolean).length;
  const open = (id: string) => onOpen({ module: "incoming", id });

  return (
    <div className="space-y-3">
      <FilterBar
        q={q}
        setQ={setQ}
        placeholder="Cari nomor dokumen, pengirim, perihal"
        active={active}
        onReset={() => {
          setQ("");
          setF({ documentType: "", priority: "", status: "" });
        }}
      >
        <Sel
          label="Semua Jenis"
          value={f.documentType}
          onChange={set("documentType")}
          options={INCOMING_DOC_TYPES}
        />
        <Sel
          label="Semua Prioritas"
          value={f.priority}
          onChange={set("priority")}
          options={PRIORITIES}
        />
        <Sel
          label="Semua Status"
          value={f.status}
          onChange={set("status")}
          options={DOC_STATUSES}
        />
      </FilterBar>
      <ListState
        loading={list.loading}
        error={list.error}
        empty={list.items.length === 0}
        onRetry={list.reload}
      >
        <div className="grid gap-3 md:grid-cols-2 lg:hidden">
          {list.items.map((r) => (
            <CardShell key={r.id} onOpen={() => open(r.id)}>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono text-xs text-muted-foreground">
                  {r.documentNumber}
                </span>
                <PriorityBadge value={r.priority} />
                <span className="ml-auto">
                  <DocStatusBadge value={r.status} />
                </span>
              </div>
              <div>
                <h3 className="font-semibold">{r.documentType}</h3>
                <p className={`mt-0.5 text-sm text-muted-foreground ${clamp2}`}>
                  {r.subject || "(tanpa perihal)"}
                </p>
                <p className="break-all text-sm text-muted-foreground">
                  Dari {r.sender || "-"}
                </p>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <Meta label="Terima">{formatDateID(r.receivedDate)}</Meta>
                <Meta label="Naik VP">
                  {r.submittedToVPDate ? formatDateID(r.submittedToVPDate) : ""}
                </Meta>
                <Meta label="TTD">
                  {r.signedDate ? formatDateID(r.signedDate) : ""}
                </Meta>
              </div>
              <FileChip has={!!r.file} />
            </CardShell>
          ))}
        </div>
        <DesktopTable
          rows={list.items}
          onOpen={open}
          cols={[
            {
              head: "Nomor",
              cell: (r) => (
                <span className="font-mono text-xs">{r.documentNumber}</span>
              ),
              className: "w-28",
            },
            {
              head: "Terima",
              cell: (r) => formatDateID(r.receivedDate),
              className: "w-28",
            },
            { head: "Jenis", cell: (r) => r.documentType, className: "w-28" },
            {
              head: "Prioritas",
              cell: (r) => <PriorityBadge value={r.priority} />,
              className: "w-24",
            },
            {
              head: "Pengirim / Perihal",
              cell: (r) => (
                <>
                  <p className="break-all">{r.sender || "-"}</p>
                  <p className={`text-muted-foreground ${clamp2}`}>
                    {r.subject}
                  </p>
                </>
              ),
              className: "w-[26%]",
            },
            {
              head: "Status",
              cell: (r) => <DocStatusBadge value={r.status} />,
              className: "w-28",
            },
            {
              head: "Naik VP",
              cell: (r) =>
                r.submittedToVPDate ? formatDateID(r.submittedToVPDate) : "-",
              className: "w-28",
            },
            {
              head: "TTD",
              cell: (r) => (r.signedDate ? formatDateID(r.signedDate) : "-"),
              className: "w-28",
            },
            {
              head: "Scan",
              cell: (r) => <FileChip has={!!r.file} />,
              className: "w-32",
            },
          ]}
        />
        <MoreButton
          hasMore={list.hasMore}
          loading={list.loadingMore}
          onClick={list.loadMore}
          shown={list.items.length}
          total={list.meta?.total ?? 0}
        />
      </ListState>
    </div>
  );
}
