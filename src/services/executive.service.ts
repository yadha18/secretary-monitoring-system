import { connectDB } from "@/lib/mongodb";
import { parseDateOnly } from "@/lib/date";
import type { ActivitiesQuery } from "@/lib/validations/executive";
import { ActionTracker } from "@/models/ActionTracker";
import { AmsDocument } from "@/models/AmsDocument";
import { IncomingDocument } from "@/models/IncomingDocument";
import type { ActivityItem, PageMeta } from "@/types";

const kindOf = (c: Date, u: Date): ActivityItem["kind"] =>
  new Date(u).getTime() - new Date(c).getTime() < 2000 ? "created" : "updated";

/**
 * Umpan aktivitas gabungan 3 modul, diurutkan dari yang terbaru (berdasar updatedAt).
 * Catatan: aplikasi belum menyimpan riwayat perubahan per-field, sehingga jenis aktivitas
 * dibatasi pada "baru" dan "diperbarui" (bukan "status berubah"/"deadline berubah").
 */
export async function listActivities(
  q: ActivitiesQuery,
): Promise<{ data: ActivityItem[]; meta: PageMeta }> {
  await connectDB();
  const window: Record<string, Date> = {};
  if (q.from) window.$gte = parseDateOnly(q.from);
  if (q.to) window.$lt = new Date(parseDateOnly(q.to).getTime() + 86_400_000);
  // updatedAt disimpan sebagai instan; tanggal-saja WIB ≈ UTC 00:00, selisih 7 jam diabaikan untuk umpan ini.
  const filter = q.from || q.to ? { updatedAt: window } : {};
  const take = q.page * q.pageSize; // cukup untuk menggabung halaman 1..page

  const want = (m: string) => !q.module || q.module === m;
  const [at, ams, inc, nAt, nAms, nInc] = await Promise.all([
    want("action-tracker")
      ? ActionTracker.find(filter)
          .sort({ updatedAt: -1 })
          .limit(take)
          .select("number agenda createdAt updatedAt")
          .lean()
      : [],
    want("ams")
      ? AmsDocument.find(filter)
          .sort({ updatedAt: -1 })
          .limit(take)
          .select(
            "documentNumber documentType sender createdAt updatedAt file.fileName",
          )
          .lean()
      : [],
    want("incoming")
      ? IncomingDocument.find(filter)
          .sort({ updatedAt: -1 })
          .limit(take)
          .select(
            "documentNumber documentType sender subject createdAt updatedAt",
          )
          .lean()
      : [],
    want("action-tracker") ? ActionTracker.countDocuments(filter) : 0,
    want("ams") ? AmsDocument.countDocuments(filter) : 0,
    want("incoming") ? IncomingDocument.countDocuments(filter) : 0,
  ]);

  const items: ActivityItem[] = [
    ...at.map((d) => ({
      id: String(d._id),
      module: "action-tracker" as const,
      kind: kindOf(d.createdAt, d.updatedAt),
      title: d.number,
      description: d.agenda,
      at: new Date(d.updatedAt).toISOString(),
    })),
    ...ams.map((d) => ({
      id: String(d._id),
      module: "ams" as const,
      kind: kindOf(d.createdAt, d.updatedAt),
      title: d.documentNumber,
      description: [d.documentType, d.sender].filter(Boolean).join(" · "),
      at: new Date(d.updatedAt).toISOString(),
    })),
    ...inc.map((d) => ({
      id: String(d._id),
      module: "incoming" as const,
      kind: kindOf(d.createdAt, d.updatedAt),
      title: d.documentNumber,
      description: d.subject || d.sender || d.documentType,
      at: new Date(d.updatedAt).toISOString(),
    })),
  ].sort((a, b) => b.at.localeCompare(a.at));

  const total = nAt + nAms + nInc;
  return {
    data: items.slice((q.page - 1) * q.pageSize, q.page * q.pageSize),
    meta: {
      page: q.page,
      pageSize: q.pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / q.pageSize)),
    },
  };
}
