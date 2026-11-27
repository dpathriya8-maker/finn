"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { alertCount } from "@/lib/alerts";
import { usePortfolioBrief } from "@/lib/portfolio";
import { useSettings } from "@/lib/settings";
import type { AppConfig } from "@/lib/types";
import { useAlertsUnseen } from "@/lib/alertsSeen";
import { useJson } from "@/lib/useJson";

type Item = { label: string; href: string | null; icon: ReactNode };

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-6"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

const ITEMS: Item[] = [
  {
    label: "Brief",
    href: "/",
    icon: (
      <Icon>
        <path d="M4 6h16M4 12h16M4 18h10" />
      </Icon>
    ),
  },
  {
    label: "Alerts",
    href: "/alerts",
    icon: (
      <Icon>
        <path d="M12 3a6 6 0 0 0-6 6v4l-2 3h16l-2-3V9a6 6 0 0 0-6-6zM10 19a2 2 0 0 0 4 0" />
      </Icon>
    ),
  },
  {
    label: "Research",
    href: "/research",
    icon: (
      <Icon>
        <circle cx="11" cy="11" r="6" />
        <path d="M20 20l-4.5-4.5" />
      </Icon>
    ),
  },
  {
    label: "Experts",
    href: "/experts",
    icon: (
      <Icon>
        <circle cx="9" cy="8" r="3" />
        <path d="M3 19c0-3 2.7-5 6-5s6 2 6 5M16 5.5a3 3 0 0 1 0 5.5M18 14.5c1.8.6 3 2.2 3 4.5" />
      </Icon>
    ),
  },
  {
    label: "You",
    href: "/settings",
    icon: (
      <Icon>
        <circle cx="12" cy="8" r="3.5" />
        <path d="M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6" />
      </Icon>
    ),
  },
];

/** Thumb-zone navigation. The Alerts tab shows how many alerts the user's own lines produce right now. */
export function BottomNav() {
  const pathname = usePathname();
  const brief = usePortfolioBrief();
  const config = useJson<AppConfig>("/data/config.json");
  const settings = useSettings(config.kind === "ready" ? config.data : null);
  const alerts = brief.kind === "ready" ? alertCount(brief.data, settings) : 0;
  const unseen = useAlertsUnseen(brief.kind === "ready" ? brief.data.generated_at : undefined);

  return (
    <nav
      aria-label="Main"
      className="sticky bottom-0 z-20 w-full border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="grid grid-cols-5">
        {ITEMS.map((item) => {
          const base = "flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs";
          if (!item.href) {
            return (
              <li key={item.label}>
                <span aria-disabled="true" className={`${base} font-medium text-ink-faint opacity-60`}>
                  {item.icon}
                  {item.label}
                </span>
              </li>
            );
          }
          const active = item.href === "/" ? pathname === "/" || pathname === "/filings" : pathname.startsWith(item.href);
          const showDot = item.label === "Alerts" && alerts > 0 && unseen;
          return (
            <li key={item.label}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                aria-label={showDot ? "Alerts, something new" : undefined}
                className={`${base} ${active ? "font-semibold text-accent" : "font-medium text-ink-faint"}`}
              >
                <span className="relative">
                  {item.icon}
                  {showDot && (
                    <span aria-hidden="true" className="absolute -right-1.5 -top-0.5 size-2.5 rounded-full bg-accent-bg ring-2 ring-surface" />
                  )}
                </span>
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
