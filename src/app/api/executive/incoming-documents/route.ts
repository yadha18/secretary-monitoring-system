import { NextResponse } from "next/server";

import { readQuery } from "@/lib/api";
import { executiveRoute } from "@/lib/executive";
import { incomingDocumentListSchema } from "@/lib/validations/incoming-document";
import { listIncomingDocuments } from "@/services/incoming-document.service";

export const GET = executiveRoute(async (req) => {
  return NextResponse.json(
    await listIncomingDocuments(readQuery(req, incomingDocumentListSchema)),
    { headers: { "Cache-Control": "no-store" } },
  );
});
