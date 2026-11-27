import Link from "next/link";
import type { ReactNode } from "react";
import { BarChartIcon, BellIcon, CoinIcon, FileIcon, PeopleIcon, PersonIcon, StarIcon } from "@/components/ui/Icons";

const SHORTCUTS: { label: string; href: string; tint: string; icon: ReactNode }[] = [
  { label: "My investments", href: "/settings/investments", tint: "bg-accent-soft text-accent", icon: <CoinIcon size={22} /> },
  { label: "Alerts", href: "/alerts", tint: "bg-bad-bg text-bad", icon: <BellIcon size={22} /> },
  { label: "Results", href: "/filings?show=results", tint: "bg-info-bg text-info", icon: <BarChartIcon size={22} /> },
  { label: "Mgmt changes", href: "/filings?show=management", tint: "bg-violet-bg text-violet", icon: <PersonIcon size={22} /> },
  { label: "Filings", href: "/filings", tint: "bg-teal-bg text-teal", icon: <FileIcon size={22} /> },
  { label: "Experts", href: "/experts", tint: "bg-orange-bg text-orange", icon: <PeopleIcon size={22} /> },
  { label: "Following", href: "/settings/following", tint: "bg-good-bg text-good", icon: <StarIcon size={22} /> },
];

/** Shortcuts to the screens, in a row that swipes. Each has its own icon colour and tile. */
export function IconRow() {
  return (
    <ul aria-label="Shortcuts" className="no-scrollbar -mx-4 mt-2 flex overflow-x-auto overscroll-x-contain px-3 py-1" data-testid="shortcuts">
      {SHORTCUTS.map((s) => (
        <li key={s.label} className="w-[4.25rem] shrink-0">
          <Link href={s.href} className="flex flex-col items-center gap-1 rounded-button py-1 text-center">
            <span className={`inline-flex size-12 items-center justify-center rounded-card ${s.tint}`}>{s.icon}</span>
            <span className="text-xs font-medium text-ink-soft">{s.label}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
