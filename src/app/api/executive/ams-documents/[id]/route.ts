import { NextResponse } from "next/server";

import { readId } from "@/lib/api";
import { executiveRoute } from "@/lib/executive";
import { getAmsDocument } from "@/services/ams-document.service";

export const GET = executiveRoute(async (_req, ctx) => {
  return NextResponse.json(
    { data: await getAmsDocument(await readId(ctx)) },
    { headers: { "Cache-Control": "no-store" } },
  );
});
