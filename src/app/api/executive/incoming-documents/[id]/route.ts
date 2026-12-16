import { NextResponse } from "next/server";

import { readId } from "@/lib/api";
import { executiveRoute } from "@/lib/executive";
import { getIncomingDocument } from "@/services/incoming-document.service";

export const GET = executiveRoute(async (_req, ctx) => {
  return NextResponse.json(
    { data: await getIncomingDocument(await readId(ctx)) },
    { headers: { "Cache-Control": "no-store" } },
  );
});
