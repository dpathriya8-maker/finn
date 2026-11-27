import { LIMITS, type Tier } from "@/lib/plan";

const LOOK: Record<Tier, string> = { free: "bg-neutral-bg text-ink-soft", plus: "bg-teal-bg text-teal", pro: "bg-gold-bg text-gold" };

export function PlanBadge({ tier }: { tier: Tier }) {
  return (
    <span className={`inline-block shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${LOOK[tier]}`} data-testid="plan-badge">
      {LIMITS[tier].name}
    </span>
  );
}
