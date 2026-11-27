import Link from "next/link";
import type { ReactNode } from "react";
import { BarChartIcon, BellIcon, FileIcon, PeopleIcon, PersonIcon, StarIcon } from "@/components/ui/Icons";

const SHORTCUTS: { label: string; href: string; tint: string; icon: ReactNode }[] = [
  { label: "Alerts", href: "/alerts", tint: "bg-tint-attention", icon: <BellIcon size={22} /> },
  { label: "Results", href: "/filings?show=results", tint: "bg-tint-results", icon: <BarChartIcon size={22} /> },
  { label: "Mgmt changes", href: "/filings?show=management", tint: "bg-accent-soft", icon: <PersonIcon size={22} /> },
  { label: "Filings", href: "/filings", tint: "bg-accent-soft", icon: <FileIcon size={22} /> },
  { label: "Experts", href: "/experts", tint: "bg-tint-experts", icon: <PeopleIcon size={22} /> },
  { label: "Following", href: "/settings/following", tint: "bg-tint-follow", icon: <StarIcon size={22} /> },
];

/** Shortcuts to the screens, in a row that swipes. The tint of each square matches the shelf it belongs to. */
export function IconRow() {
  return (
    <ul aria-label="Shortcuts" className="no-scrollbar -mx-4 mt-2 flex overflow-x-auto overscroll-x-contain px-3 py-1" data-testid="shortcuts">
      {SHORTCUTS.map((s) => (
        <li key={s.label} className="w-[4.25rem] shrink-0">
          <Link href={s.href} className="flex flex-col items-center gap-1 rounded-button py-1 text-center">
            <span className={`inline-flex size-12 items-center justify-center rounded-card text-ink ${s.tint}`}>{s.icon}</span>
            <span className="text-xs font-medium text-ink-soft">{s.label}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
