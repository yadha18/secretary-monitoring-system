"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Check, Circle, Download, Eye } from "lucide-react";

import {
  ActionStatusBadge,
  DocStatusBadge,
  OverdueBadge,
  PriorityBadge,
} from "@/components/shared/badges";
import { DetailList } from "@/components/shared/detail-list";
import { FilePreviewDialog } from "@/components/shared/file-preview-dialog";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { apiFetch } from "@/lib/api-client";
import { formatDateID } from "@/lib/date";
import type { FileModule } from "@/lib/file-rules";
import type {
  ActionTrackerDto,
  AmsDocumentDto,
  FileDto,
  IncomingDocumentDto,
} from "@/types";
import { ProgressBar } from "./bits";
import type { DetailRef } from "./lists";

const ENDPOINT = {
  action: "action-trackers",
  ams: "ams-documents",
  incoming: "incoming-documents",
} as const;
export const execFileUrl = (
  module: FileModule,
  id: string,
  disposition: "inline" | "attachment",
) =>
  `/api/executive/files?module=${module}&id=${id}&disposition=${disposition}`;

const dt = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});
const fmtSize = (n: number) =>
  n >= 1048576
    ? `${(n / 1048576).toFixed(1)} MB`
    : `${Math.max(1, Math.round(n / 1024))} KB`;

function Section({
  title,
  defaultOpen = true,
  children,
}: {
  title: string;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  return (
    <details open={defaultOpen} className="group rounded-xl border bg-card">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-semibold marker:hidden [&::-webkit-details-marker]:hidden">
        {title}
        <span
          className="text-muted-foreground transition-transform group-open:rotate-180"
          aria-hidden
        >
          ▾
        </span>
      </summary>
      <div className="border-t px-4 py-4">{children}</div>
    </details>
  );
}

function FileBlock({
  module,
  id,
  file,
  filesEnabled,
}: {
  module: FileModule;
  id: string;
  file: FileDto | null;
  filesEnabled: boolean;
}) {
  const [preview, setPreview] = useState(false);
  if (!file)
    return (
      <p className="text-sm text-muted-foreground">
        Belum ada hasil scan yang diunggah.
      </p>
    );
  return (
    <div className="space-y-3">
      <div>
        <p className="break-all text-sm font-medium">{file.fileName}</p>
        <p className="text-xs text-muted-foreground">
          {fmtSize(file.fileSize)} · diunggah{" "}
          {dt.format(new Date(file.uploadedAt))}
        </p>
      </div>
      {filesEnabled ? (
        <div className="flex flex-wrap gap-2">
          <Button
            className="h-11 flex-1 sm:flex-none"
            onClick={() => setPreview(true)}
          >
            <Eye /> Lihat
          </Button>
          <Button
            asChild
            variant="outline"
            className="h-11 flex-1 sm:flex-none"
          >
            <a href={execFileUrl(module, id, "attachment")}>
              <Download /> Unduh
            </a>
          </Button>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          Pratinjau dan unduhan file dinonaktifkan; hanya informasi file yang
          ditampilkan.
        </p>
      )}
      <FilePreviewDialog
        open={preview}
        onOpenChange={setPreview}
        module={module}
        id={id}
        file={file}
        urlOf={execFileUrl}
      />
    </div>
  );
}

function Timeline({
  steps,
}: {
  steps: { label: string; date?: string; done: boolean; note?: string }[];
}) {
  return (
    <ol className="relative space-y-4 border-l pl-6">
      {steps.map((s) => (
        <li key={s.label} className="relative">
          <span
            className={`absolute -left-[33px] flex size-6 items-center justify-center rounded-full border-2 bg-card ${s.done ? "border-green-600 bg-green-600 text-white" : "border-muted-foreground/40 text-muted-foreground/40"}`}
          >
            {s.done ? (
              <Check className="size-3.5" aria-hidden />
            ) : (
              <Circle className="size-2.5" aria-hidden />
            )}
          </span>
          <p
            className={`text-sm font-medium ${s.done ? "" : "text-muted-foreground"}`}
          >
            {s.label}
          </p>
          <p className="text-xs text-muted-foreground">
            {s.date
              ? formatDateID(s.date)
              : (s.note ?? (s.done ? "" : "Belum"))}
          </p>
        </li>
      ))}
    </ol>
  );
}

type Loaded =
  | { module: "action"; data: ActionTrackerDto }
  | { module: "ams"; data: AmsDocumentDto }
  | { module: "incoming"; data: IncomingDocumentDto };

export function DetailSheet({
  detail,
  onClose,
  filesEnabled,
}: {
  detail: DetailRef | null;
  onClose: () => void;
  filesEnabled: boolean;
}) {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!detail) return;
    const c = new AbortController();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoaded(null);
    setError(null);
    apiFetch<{ data: Loaded["data"] }>(
      `/api/executive/${ENDPOINT[detail.module]}/${detail.id}`,
      { signal: c.signal },
    )
      .then((r) => setLoaded({ module: detail.module, data: r.data } as Loaded))
      .catch(
        (e) =>
          e?.name !== "AbortError" &&
          setError(e?.message ?? "Gagal memuat detail."),
      );
    return () => c.abort();
  }, [detail]);

  const title = !detail
    ? ""
    : detail.module === "action"
      ? "Detail Action Tracker"
      : detail.module === "ams"
        ? "Detail Dokumen AMS"
        : "Detail Dokumen Masuk";

  return (
    <Sheet open={!!detail} onOpenChange={(o) => !o && onClose()}>
      <SheetContent
        title={title}
        description={
          loaded
            ? "number" in loaded.data
              ? loaded.data.number
              : loaded.data.documentNumber
            : "Memuat..."
        }
        aria-describedby={undefined}
      >
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4 sm:p-6">
          {error && (
            <p
              role="alert"
              className="rounded-lg bg-red-50 p-3 text-sm text-red-800"
            >
              {error}
            </p>
          )}
          {!loaded && !error && (
            <div className="space-y-3" aria-busy="true">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-28 animate-pulse rounded-xl bg-muted"
                />
              ))}
            </div>
          )}
          {loaded?.module === "action" && <ActionDetail d={loaded.data} />}
          {loaded?.module === "ams" && (
            <AmsDetail d={loaded.data} filesEnabled={filesEnabled} />
          )}
          {loaded?.module === "incoming" && (
            <IncomingDetail d={loaded.data} filesEnabled={filesEnabled} />
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

function ActionDetail({ d }: { d: ActionTrackerDto }) {
  return (
    <>
      <div className="flex flex-wrap items-center gap-1.5">
        <PriorityBadge value={d.priority} />
        <ActionStatusBadge value={d.status} />
        {d.isOverdue && <OverdueBadge />}
      </div>
      <div className="rounded-xl border bg-card p-4">
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Progress
        </p>
        <ProgressBar value={d.progress} />
      </div>
      <Section title="Informasi Utama">
        <DetailList
          items={[
            { label: "Nomor", value: d.number },
            {
              label: "Tanggal Rapat/Instruksi",
              value: formatDateID(d.meetingDate),
            },
            { label: "Agenda/Kegiatan", value: d.agenda },
            { label: "Action Item / Tindak Lanjut", value: d.actionItem },
            { label: "PIC", value: d.pic },
            { label: "Divisi/Unit", value: d.department },
          ]}
        />
      </Section>
      <Section title="Jadwal & Pembaruan">
        <DetailList
          items={[
            { label: "Tanggal Mulai", value: formatDateID(d.startDate) },
            { label: "Deadline", value: formatDateID(d.deadline) },
            {
              label: "Update Terakhir",
              value: dt.format(new Date(d.lastUpdated)),
            },
          ]}
        />
      </Section>
    </>
  );
}

function AmsDetail({
  d,
  filesEnabled,
}: {
  d: AmsDocumentDto;
  filesEnabled: boolean;
}) {
  return (
    <>
      <div className="flex flex-wrap items-center gap-1.5">
        <PriorityBadge value={d.priority} />
        <DocStatusBadge value={d.status} />
        {d.isOverdue && <OverdueBadge />}
      </div>
      <Section title="Informasi Dokumen">
        <DetailList
          items={[
            { label: "Nomor Dokumen", value: d.documentNumber },
            { label: "Jenis Dokumen", value: d.documentType },
            { label: "Tanggal Terima", value: formatDateID(d.receivedDate) },
            {
              label: "Tanggal Dokumen",
              value: d.documentDate ? formatDateID(d.documentDate) : "",
            },
            { label: "Pengirim", value: d.sender },
            { label: "Tujuan", value: d.recipient },
            { label: "Tembusan", value: d.cc },
            { label: "Posisi", value: d.position },
          ]}
        />
      </Section>
      <Section title="Tindak Lanjut">
        <DetailList
          items={[
            { label: "Kebutuhan Tindak Lanjut", value: d.needsFollowUp },
            {
              label: "Status Tindak Lanjut",
              value: <DocStatusBadge value={d.followUpStatus} />,
            },
            {
              label: "Due Date",
              value: d.followUpDueDate ? formatDateID(d.followUpDueDate) : "",
            },
            { label: "Keterangan", value: d.followUpDescription },
          ]}
        />
      </Section>
      <Section title="Hasil Scan Dokumen">
        <FileBlock
          module="ams"
          id={d.id}
          file={d.file}
          filesEnabled={filesEnabled}
        />
      </Section>
    </>
  );
}

function IncomingDetail({
  d,
  filesEnabled,
}: {
  d: IncomingDocumentDto;
  filesEnabled: boolean;
}) {
  const started = d.status !== "Belum dimulai";
  return (
    <>
      <div className="flex flex-wrap items-center gap-1.5">
        <PriorityBadge value={d.priority} />
        <DocStatusBadge value={d.status} />
      </div>
      <Section title="Perjalanan Dokumen">
        <Timeline
          steps={[
            {
              label: "Dokumen diterima",
              date: d.receivedDate,
              done: !!d.receivedDate,
            },
            {
              label: "Dokumen diproses",
              done: started,
              note: started ? d.status : "Belum dimulai",
            },
            {
              label: "Dokumen naik ke VP",
              date: d.submittedToVPDate,
              done: !!d.submittedToVPDate,
            },
            {
              label: "Dokumen ditandatangani",
              date: d.signedDate,
              done: !!d.signedDate,
            },
            {
              label: "Dokumen selesai",
              done: d.status === "Selesai",
              note: d.status === "Selesai" ? "Selesai" : "Belum",
            },
          ]}
        />
      </Section>
      <Section title="Informasi Dokumen">
        <DetailList
          items={[
            { label: "Nomor Dokumen", value: d.documentNumber },
            { label: "Jenis Dokumen", value: d.documentType },
            { label: "Tanggal Terima", value: formatDateID(d.receivedDate) },
            {
              label: "Tanggal Dokumen",
              value: d.documentDate ? formatDateID(d.documentDate) : "",
            },
            { label: "Pengirim", value: d.sender },
            { label: "Perihal", value: d.subject },
            { label: "Catatan", value: d.notes },
          ]}
        />
      </Section>
      <Section title="Scan Dokumen">
        <FileBlock
          module="incoming"
          id={d.id}
          file={d.file}
          filesEnabled={filesEnabled}
        />
      </Section>
    </>
  );
}
