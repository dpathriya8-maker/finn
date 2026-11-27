import type { Metadata } from "next";
import { Suspense } from "react";
import { FilingsList } from "@/components/brief/FilingsList";

export const metadata: Metadata = { title: "Filings · Stockwise" };

export default function FilingsPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-card bg-line" aria-label="Loading" />}>
      <FilingsList />
    </Suspense>
  );
}
