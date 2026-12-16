import type { NextRequest } from "next/server";

import { handleApiError, AppError } from "@/lib/errors";
import { clientIp, enforceRateLimit } from "@/lib/rate-limit";

type Ctx = { params: Promise<Record<string, string>> };

export const executiveEnabled = () => process.env.EXECUTIVE_ENABLED !== "false";
/** "open" (default): preview/unduh file diizinkan; "metadata": file tidak dapat dibuka. */
export const executiveFilesOpen = () =>
  process.env.EXECUTIVE_FILE_ACCESS !== "metadata";

/**
 * Pembungkus API publik Executive View. Hanya untuk handler GET (file route hanya mengekspor GET,
 * sehingga metode lain otomatis 405 oleh Next.js). Menerapkan saklar EXECUTIVE_ENABLED dan rate limit per IP.
 */
export function executiveRoute(
  handler: (req: NextRequest, ctx: Ctx) => Promise<Response>,
  opts: { limit?: number; bucket?: string } = {},
) {
  return async (req: NextRequest, ctx: Ctx) => {
    try {
      if (!executiveEnabled())
        throw new AppError("NOT_FOUND", "Halaman tidak tersedia.");
      await enforceRateLimit(
        `exec:${opts.bucket ?? "api"}:${clientIp(req.headers)}`,
        opts.limit ?? 120,
        60,
      );
      return await handler(req, ctx);
    } catch (err) {
      return handleApiError(err);
    }
  };
}
