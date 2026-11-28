import type { Metadata } from "next";
import { ExpertsScreen } from "@/components/experts/ExpertsScreen";
import { BRAND_NAME } from "@/lib/brand";

export const metadata: Metadata = { title: `Experts · ${BRAND_NAME}` };

export default function ExpertsPage() {
  return (
    <section aria-labelledby="experts-title" className="pt-4">
      <h1 id="experts-title" className="text-title font-semibold tracking-tight">
        Experts
      </h1>
      <ExpertsScreen />
    </section>
  );
}
