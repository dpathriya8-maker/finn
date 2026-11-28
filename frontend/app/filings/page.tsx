import type { Metadata } from "next";
import { Suspense } from "react";
import { FilingsList } from "@/components/brief/FilingsList";
import { BRAND_NAME } from "@/lib/brand";

export const metadata: Metadata = { title: `Filings · ${BRAND_NAME}` };

export default function FilingsPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-card bg-line" aria-label="Loading" />}>
      <FilingsList />
    </Suspense>
  );
}
