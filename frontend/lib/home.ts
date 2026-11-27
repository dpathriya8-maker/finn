import { groupByCompany, HIGH_MIN, thingsThatMatter, type CompanyGroup, type Groups, type SummaryPart } from "@/lib/brief";
import type { Item } from "@/lib/types";

/** What the home screen shows, worked out from the same priority groups as the full list. No new rules about importance. */

/** Never more than this many cards on one shelf; the rest is behind "See all". */
export const SHELF_MAX = 6;

const TONE_RANK: Record<Item["tone"], number> = { bad: 0, watch: 1, good: 2, neutral: 2 };

const rankOf = (group: CompanyGroup) => Math.min(...group.items.map((item) => TONE_RANK[item.tone]));

/** Risks first, then watch items, then the rest; within each, the order the priorities already gave. */
function riskFirst(groups: CompanyGroup[]): CompanyGroup[] {
  return [...groups].sort((a, b) => rankOf(a) - rankOf(b));
}

/** Companies with a filing that needs attention (priority HIGH_MIN or above), showing those filings. */
export function attentionShelf(groups: Groups): CompanyGroup[] {
  return riskFirst(groupByCompany(groups.high));
}

/** Every material or lower-priority filing of one category, a card per company. Routine filings never appear. */
export function categoryShelf(groups: Groups, category: string): CompanyGroup[] {
  return riskFirst(groupByCompany([...groups.high, ...groups.medium, ...groups.low].filter((item) => item.category === category)));
}

/** The Results shelf: results that are not already under Needs attention, so a risky result is shown once. */
export function resultsShelf(groups: Groups): CompanyGroup[] {
  return categoryShelf({ ...groups, high: [] }, "results");
}

/** The filings the shelves do not show: material but not urgent, and lower priority (results have their own shelf). */
export function leftOver(groups: Groups): { worth: Item[]; low: Item[] } {
  const other = (item: Item) => item.category !== "results";
  return { worth: groups.medium.filter(other), low: groups.low.filter(other) };
}

/** "3 things changed, 1 needs attention", or the quiet-day line when nothing material is in the window. */
export function homeSummary(groups: Groups, companyCount: number): SummaryPart[] {
  const changed = thingsThatMatter(groups);
  if (changed === 0) {
    return [{ text: `Quiet day: nothing needs action across your ${companyCount} ${companyCount === 1 ? "company" : "companies"}`, tone: "good" }];
  }
  const urgent = [...groups.high, ...groups.medium].filter((item) => item.priority >= HIGH_MIN).length;
  const first: SummaryPart = { text: `${changed} ${changed === 1 ? "thing" : "things"} changed` };
  if (urgent === 0) return [first, { text: "nothing urgent" }];
  return [first, { text: `${urgent} ${urgent === 1 ? "needs" : "need"} attention` }];
}

/** A card is reviewed once every filing on it has been seen or opened, so a new filing makes it unreviewed again. */
export function reviewProgress(cards: readonly (readonly string[])[], seen: ReadonlySet<string>): { total: number; done: number; left: number } {
  const done = cards.filter((ids) => ids.every((id) => seen.has(id))).length;
  return { total: cards.length, done, left: cards.length - done };
}
