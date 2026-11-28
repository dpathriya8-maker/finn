import type { Metadata } from "next";
import { AlertsScreen } from "@/components/alerts/AlertsScreen";
import { WindowHeader } from "@/components/WindowHeader";
import { BRAND_NAME } from "@/lib/brand";

export const metadata: Metadata = { title: `Alerts · ${BRAND_NAME}` };

export default function AlertsPage() {
  return (
    <>
      <WindowHeader title="Alerts" staleTitle="Latest alerts">
        <p className="mt-1 text-sm text-ink-soft">Only what crosses your own lines.</p>
      </WindowHeader>

      <div className="mt-5">
        <AlertsScreen />
      </div>
    </>
  );
}
