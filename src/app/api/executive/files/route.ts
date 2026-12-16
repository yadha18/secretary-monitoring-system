import { readQuery } from "@/lib/api";
import { AppError } from "@/lib/errors";
import { executiveFilesOpen, executiveRoute } from "@/lib/executive";
import { fileQuerySchema } from "@/lib/validations/file";
import { openFile } from "@/services/file.service";

/**
 * Preview/unduh file untuk Executive View. Blob tetap private; file dialirkan oleh server
 * (tidak ada URL Blob yang dibuka ke klien). Dapat dimatikan dengan EXECUTIVE_FILE_ACCESS=metadata.
 */
export const GET = executiveRoute(
  async (req) => {
    if (!executiveFilesOpen())
      throw new AppError(
        "FORBIDDEN",
        "Akses file dinonaktifkan; hanya metadata yang tersedia.",
      );
    const { module, id, disposition } = readQuery(req, fileQuerySchema);
    const { meta, stream } = await openFile(module, id);

    const ascii = meta.fileName
      .replace(/[^\x20-\x7e]/g, "_")
      .replace(/["\\]/g, "_");
    return new Response(stream, {
      headers: {
        "Content-Type": meta.mimeType,
        "Content-Length": String(meta.fileSize),
        "Content-Disposition": `${disposition}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(meta.fileName)}`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      },
    });
  },
  { limit: 40, bucket: "file" },
);
