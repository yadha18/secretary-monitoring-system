import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ExecutiveApp } from "@/components/executive/executive-app";
import { executiveEnabled, executiveFilesOpen } from "@/lib/executive";

export const metadata: Metadata = {
  title: "Executive View · Secretary Monitoring",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

export default function Page() {
  if (!executiveEnabled()) notFound();
  return (
    <Suspense
      fallback={
        <div className="p-6 text-sm text-muted-foreground">Memuat...</div>
      }
    >
      <ExecutiveApp filesEnabled={executiveFilesOpen()} />
    </Suspense>
  );
}
