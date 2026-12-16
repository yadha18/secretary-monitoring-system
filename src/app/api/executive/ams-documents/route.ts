import { NextResponse } from "next/server";

import { readQuery } from "@/lib/api";
import { executiveRoute } from "@/lib/executive";
import { amsDocumentListSchema } from "@/lib/validations/ams-document";
import { listAmsDocuments } from "@/services/ams-document.service";

export const GET = executiveRoute(async (req) => {
  return NextResponse.json(
    await listAmsDocuments(readQuery(req, amsDocumentListSchema)),
    { headers: { "Cache-Control": "no-store" } },
  );
});
