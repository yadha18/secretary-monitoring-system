import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { DashboardData } from "@/types";
import { ProgressBar } from "./bits";

type Tone = "navy" | "blue" | "green" | "red" | "amber" | "gray";
const TONE: Record<Tone, string> = {
  navy: "border-l-primary",
  blue: "border-l-blue-600",
  green: "border-l-green-600",
  red: "border-l-red-600",
  amber: "border-l-amber-500",
  gray: "border-l-slate-400",
};
const nf = new Intl.NumberFormat("id-ID");

function Stat({
  label,
  value,
  tone,
  onClick,
}: {
  label: string;
  value: number;
  tone: Tone;
  onClick?: () => void;
}) {
  const body = (
    <>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">
        {nf.format(value)}
      </p>
    </>
  );
  const cls = cn(
    "rounded-xl border border-l-4 bg-card p-3.5 text-left shadow-xs",
    TONE[tone],
  );
  return onClick ? (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        cls,
        "min-h-[72px] transition-colors hover:bg-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
      )}
    >
      {body}
    </button>
  ) : (
    <div className={cls}>{body}</div>
  );
}

function Group({
  title,
  hint,
  children,
}: {
  title: string;
  hint: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-2.5">
      <div>
        <h2 className="text-sm font-semibold text-primary">{title}</h2>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </div>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-6">
        {children}
      </div>
    </section>
  );
}

const STATUS_TONE: Tone[] = ["gray", "blue", "amber", "green"];

export function SummarySkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Memuat ringkasan">
      {[0, 1, 2].map((i) => (
        <div key={i} className="space-y-2.5">
          <Skeleton className="h-4 w-40" />
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-6">
            {Array.from({ length: 4 }, (_, j) => (
              <Skeleton key={j} className="h-[72px]" />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function Summary({
  data,
  onGo,
}: {
  data: DashboardData;
  onGo: (tab: "action" | "ams" | "incoming") => void;
}) {
  const c = data.cards;
  const ams = data.documents.statusDistribution;
  const inc = ams;
  return (
    <div className="space-y-6">
      <Group
        title="Action Tracker"
        hint="Berdasarkan tanggal rapat/instruksi pada periode terpilih."
      >
        <Stat
          label="Total Action Tracker"
          value={c.actionTotal}
          tone="navy"
          onClick={() => onGo("action")}
        />
        <Stat
          label="On Progress"
          value={c.actionOnProgress}
          tone="blue"
          onClick={() => onGo("action")}
        />
        <Stat
          label="Done"
          value={c.actionDone}
          tone="green"
          onClick={() => onGo("action")}
        />
        <Stat
          label="Overdue"
          value={c.actionOverdue}
          tone="red"
          onClick={() => onGo("action")}
        />
        <div className="col-span-2 rounded-xl border bg-card p-3.5 sm:col-span-2">
          <p className="text-xs text-muted-foreground">
            Rata-rata progress · {data.action.completionPercent}% selesai
          </p>
          <ProgressBar
            value={Math.round(data.action.averageProgress)}
            className="mt-3"
          />
        </div>
      </Group>

      <Group
        title="Dokumen AMS"
        hint="Berdasarkan tanggal terima pada periode terpilih."
      >
        <Stat
          label="Total Dokumen AMS"
          value={c.amsTotal}
          tone="navy"
          onClick={() => onGo("ams")}
        />
        {ams.map((s, i) => (
          <Stat
            key={s.name}
            label={s.name}
            value={s.ams}
            tone={STATUS_TONE[i]}
            onClick={() => onGo("ams")}
          />
        ))}
        <Stat
          label="Butuh tindak lanjut"
          value={c.amsNeedFollowUp}
          tone="red"
          onClick={() => onGo("ams")}
        />
      </Group>

      <Group
        title="Dokumen Masuk"
        hint="Berdasarkan tanggal terima pada periode terpilih."
      >
        <Stat
          label="Total Dokumen Masuk"
          value={c.incomingTotal}
          tone="navy"
          onClick={() => onGo("incoming")}
        />
        {inc.map((s, i) => (
          <Stat
            key={s.name}
            label={s.name}
            value={s.incoming}
            tone={STATUS_TONE[i]}
            onClick={() => onGo("incoming")}
          />
        ))}
      </Group>
    </div>
  );
}
