import type { Metadata, Viewport } from "next";
import { preload } from "react-dom";
import type { ReactNode } from "react";
import { BottomNav } from "@/components/BottomNav";
import { FinnMark } from "@/components/FinnMark";
import { Onboarding } from "@/components/Onboarding";
import { PlanHost } from "@/components/PlanHost";
import { StatusPill } from "@/components/StatusPill";
import { ThemeSync } from "@/components/ThemeSync";
import { BAR_COLOUR, THEME_SCRIPT } from "@/lib/themeBoot";
import "./globals.css";

export const metadata: Metadata = {
  title: "Stockwise",
  description:
    "A calm morning brief of what changed in your portfolio, and research grounded only in company filings.",
  applicationName: "Stockwise",
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/icons/apple-touch-icon.png",
  },
  appleWebApp: { capable: true, title: "Stockwise", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: BAR_COLOUR.light },
    { media: "(prefers-color-scheme: dark)", color: BAR_COLOUR.dark },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  // The two data files every screen reads (the nav's alerts dot, the Brief, Alerts, You) start downloading with the page, not after
  // the scripts have run and asked for them.
  preload("/data/brief.json", { as: "fetch", crossOrigin: "anonymous" });
  preload("/data/config.json", { as: "fetch", crossOrigin: "anonymous" });
  return (
    // The script sets data-theme on <html> before the first paint, so React is told to accept what it finds there.
    <html lang="en" data-theme="light" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <ThemeSync />
        {/* Phone-sized column, centred on wider screens. The header and the nav stay mounted as you move
            between tabs, so the engine status is not re-checked on every tap. It is `relative` and clips sideways overflow:
            nothing inside can widen the page, and the nav below is a child of this same column (sticky, not fixed), so
            it always has exactly the column's width and position. */}
        <div className="relative mx-auto flex min-h-dvh w-full max-w-[430px] flex-col overflow-x-clip bg-page md:border-x md:border-line">
          <header className="px-4 pb-2 pt-[max(0.75rem,env(safe-area-inset-top))]">
            {/* Fixed row height: the pill grows from 32px to 44px when it becomes a Retry button. */}
            <div className="flex min-h-11 items-center justify-between gap-3">
              <p className="flex items-center gap-2.5 text-xl font-bold tracking-tight">
                <FinnMark />
                Stockwise
              </p>
              <StatusPill />
            </div>
          </header>
          <main className="min-w-0 flex-1 px-4 pb-6">{children}</main>
          <BottomNav />
          <PlanHost />
          <Onboarding />
        </div>
      </body>
    </html>
  );
}
