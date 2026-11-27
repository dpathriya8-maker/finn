import { updateSettings } from "@/lib/settings";

/** Muted companies are left out of the Brief and of Alerts; this says so, and undoes it. */
export function MutedNote({ muted }: { muted: readonly string[] }) {
  if (muted.length === 0) return null;
  return (
    <p className="mt-4 flex flex-wrap items-center justify-center gap-x-2 text-center text-xs text-ink-faint">
      {muted.length} {muted.length === 1 ? "company is" : "companies are"} muted.
      <button type="button" onClick={() => updateSettings({ mutedSymbols: [] })} className="min-h-11 font-medium text-ink-soft underline underline-offset-2">
        Unmute all
      </button>
    </p>
  );
}
