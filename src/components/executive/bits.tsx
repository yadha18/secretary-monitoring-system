import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export function ProgressBar({
  value,
  className,
}: {
  value: number;
  className?: string;
}) {
  const tone =
    value >= 100
      ? "bg-green-600"
      : value >= 50
        ? "bg-blue-600"
        : "bg-slate-400";
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
        aria-label="Progress"
        className="h-2 flex-1 overflow-hidden rounded-full bg-muted"
      >
        <div
          className={cn("h-full rounded-full transition-all", tone)}
          style={{ width: `${value}%` }}
        />
      </div>
      <span className="w-9 text-right text-xs font-medium tabular-nums">
        {value}%
      </span>
    </div>
  );
}

export function FileChip({ has }: { has: boolean }) {
  return has ? (
    <Badge variant="blue">Scan tersedia</Badge>
  ) : (
    <Badge variant="gray">Belum ada scan</Badge>
  );
}

export function Meta({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="truncate text-sm">{children || "-"}</p>
    </div>
  );
}

export function ListState({
  loading,
  error,
  empty,
  onRetry,
  children,
}: {
  loading: boolean;
  error: string | null;
  empty: boolean;
  onRetry: () => void;
  children: React.ReactNode;
}) {
  if (error)
    return (
      <div
        role="alert"
        className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
      >
        {error}{" "}
        <button className="font-medium underline" onClick={onRetry}>
          Coba lagi
        </button>
      </div>
    );
  if (loading)
    return (
      <div
        className="grid gap-3 md:grid-cols-2 xl:grid-cols-3"
        aria-busy="true"
        aria-label="Memuat data"
      >
        {Array.from({ length: 4 }, (_, i) => (
          <div
            key={i}
            className="h-40 animate-pulse rounded-xl border bg-muted/60"
          />
        ))}
      </div>
    );
  if (empty)
    return (
      <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
        Tidak ada data yang sesuai.
      </p>
    );
  return <>{children}</>;
}
