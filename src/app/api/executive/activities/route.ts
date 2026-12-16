import { NextResponse } from "next/server";

import { readQuery } from "@/lib/api";
import { executiveRoute } from "@/lib/executive";
import { activitiesQuerySchema } from "@/lib/validations/executive";
import { listActivities } from "@/services/executive.service";

export const GET = executiveRoute(async (req) => {
  return NextResponse.json(
    await listActivities(readQuery(req, activitiesQuerySchema)),
    {
      headers: { "Cache-Control": "no-store" },
    },
  );
});
