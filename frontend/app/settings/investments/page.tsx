import type { Metadata } from "next";
import Link from "next/link";
import { InvestmentsScreen } from "@/components/investments/InvestmentsScreen";
import { BRAND_NAME } from "@/lib/brand";

export const metadata: Metadata = { title: `My investments · ${BRAND_NAME}` };

export default function InvestmentsPage() {
  return (
    <section aria-labelledby="investments-title" className="pt-2">
      <Link href="/settings" className="inline-flex min-h-11 items-center text-sm font-medium text-accent">
        ← You
      </Link>
      <h1 id="investments-title" className="text-title font-semibold tracking-tight">
        My investments
      </h1>
      <div className="mt-3">
        <InvestmentsScreen />
      </div>
    </section>
  );
}
