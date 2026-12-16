import { NextResponse } from "next/server";

import { readQuery } from "@/lib/api";
import { resolveRange } from "@/lib/date-range";
import { executiveRoute } from "@/lib/executive";
import { dashboardQuerySchema } from "@/lib/validations/dashboard";
import { getDashboard } from "@/services/dashboard.service";

export const GET = executiveRoute(async (req) => {
  const q = readQuery(req, dashboardQuerySchema);
  const range = resolveRange(q.range, { from: q.from, to: q.to });
  return NextResponse.json(
    { data: await getDashboard(range) },
    {
      headers: {
        "Cache-Control": "public, s-maxage=20, stale-while-revalidate=40",
      },
    },
  );
});
