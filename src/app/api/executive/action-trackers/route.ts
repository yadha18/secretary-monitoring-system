import { NextResponse } from "next/server";

import { readQuery } from "@/lib/api";
import { executiveRoute } from "@/lib/executive";
import { actionTrackerListSchema } from "@/lib/validations/action-tracker";
import { listActionTrackers } from "@/services/action-tracker.service";

export const GET = executiveRoute(async (req) => {
  return NextResponse.json(
    await listActionTrackers(readQuery(req, actionTrackerListSchema)),
    { headers: { "Cache-Control": "no-store" } },
  );
});
