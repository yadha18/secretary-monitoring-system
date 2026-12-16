import { NextResponse } from "next/server";

import { readId } from "@/lib/api";
import { executiveRoute } from "@/lib/executive";
import { getActionTracker } from "@/services/action-tracker.service";

export const GET = executiveRoute(async (_req, ctx) => {
  return NextResponse.json(
    { data: await getActionTracker(await readId(ctx)) },
    { headers: { "Cache-Control": "no-store" } },
  );
});
