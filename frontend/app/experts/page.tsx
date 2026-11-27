import type { Metadata } from "next";
import { ExpertsScreen } from "@/components/experts/ExpertsScreen";

export const metadata: Metadata = { title: "Experts · Stockwise" };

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
