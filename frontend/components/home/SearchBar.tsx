"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { SearchIcon } from "@/components/ui/Icons";

const HINTS = ["Search a company", "Ask the documents…"];

/** Looks like a search box and takes you to Research, where the ticker box and Ask the documents live. */
export function SearchBar() {
  const [hint, setHint] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setHint((n) => (n + 1) % HINTS.length), 3500);
    return () => window.clearInterval(id);
  }, []);

  return (
    <Link href="/research" aria-label="Search a company or ask the documents" className="mt-3 flex min-h-12 items-center gap-3 rounded-full border border-line bg-surface px-4 shadow-card">
      <span className="text-accent">
        <SearchIcon size={20} />
      </span>
      <span className="min-w-0 truncate text-sm text-ink-faint">{HINTS[hint]}</span>
    </Link>
  );
}
