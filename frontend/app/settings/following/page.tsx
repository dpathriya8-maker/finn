import type { Metadata } from "next";
import Link from "next/link";
import { FollowingScreen } from "@/components/follow/FollowingScreen";
import { BRAND_NAME } from "@/lib/brand";

export const metadata: Metadata = { title: `Following · ${BRAND_NAME}` };

export default function FollowingPage() {
  return (
    <section className="pt-4">
      <Link href="/settings" className="inline-flex min-h-11 min-w-11 items-center text-sm font-medium text-ink-soft">
        ← You
      </Link>
      <h1 className="text-title font-semibold tracking-tight">Following</h1>
      <div className="mt-3">
        <FollowingScreen />
      </div>
    </section>
  );
}
