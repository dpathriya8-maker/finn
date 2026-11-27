import { describe, expect, it } from "vitest";
import { groupItems } from "@/lib/brief";
import { attentionShelf, categoryShelf, homeSummary, leftOver, resultsShelf, reviewProgress } from "@/lib/home";
import { parseReviewed } from "@/lib/reviewed";
import type { Item } from "@/lib/types";

let n = 0;
function item(over: Partial<Item>): Item {
  n += 1;
  return {
    id: `i${n}`,
    symbol: "AAA",
    company: "Aaa Ltd",
    source: "bse",
    published_at: "2026-11-20T10:00:00+05:30",
    category: "press_release",
    category_label: "Update",
    card_type: "one_liner",
    priority: 50,
    routine: false,
    default_alert: false,
    why: "",
    tone: "neutral",
    headline: "Something",
    rule: "",
    subject: "",
    body: "",
    raw_category: "",
    raw_subcategory: "",
    url: null,
    size_kb: null,
    ...over,
  };
}

const groups = groupItems([
  item({ id: "big", symbol: "BIG", priority: 90 }),
  item({ id: "risk", symbol: "RSK", priority: 80, tone: "bad", category: "results" }),
  item({ id: "mid", symbol: "MID", priority: 50 }),
  item({ id: "midres", symbol: "MID", priority: 50, category: "results" }),
  item({ id: "low", symbol: "LOW", priority: 20 }),
  item({ id: "rout", symbol: "BIG", priority: 5, routine: true, category: "results" }),
]);

describe("the home shelves", () => {
  it("puts a risk ahead of a bigger neutral filing", () => {
    expect(attentionShelf(groups).map((g) => g.symbol)).toEqual(["RSK", "BIG"]);
  });
  it("gives results their own shelf, one card per company, never a routine filing", () => {
    expect(categoryShelf(groups, "results").map((g) => g.symbol)).toEqual(["RSK", "MID"]);
    expect(categoryShelf(groups, "results").flatMap((g) => g.items.map((i) => i.id))).toEqual(["risk", "midres"]);
  });
  it("leaves the rest, without results, for the collapsed rows", () => {
    expect(leftOver(groups).worth.map((i) => i.id)).toEqual(["mid"]);
    expect(leftOver(groups).low.map((i) => i.id)).toEqual(["low"]);
  });
});

describe("the summary line", () => {
  it("counts what changed and what needs attention", () => {
    expect(homeSummary(groups, 18).map((p) => p.text)).toEqual(["4 things changed", "2 need attention"]);
    expect(homeSummary(groupItems([item({ priority: 80 })]), 18).map((p) => p.text)).toEqual(["1 thing changed", "1 needs attention"]);
    expect(homeSummary(groupItems([item({ priority: 50 })]), 18).map((p) => p.text)).toEqual(["1 thing changed", "nothing urgent"]);
  });
  it("says so on a quiet day", () => {
    expect(homeSummary(groupItems([]), 18)).toEqual([{ text: "Quiet day: nothing needs action across your 18 companies", tone: "good" }]);
  });
});

describe("how far through the cards the reader is", () => {
  it("counts a card only when every filing on it has been seen", () => {
    expect(reviewProgress([["a", "b"], ["c"]], new Set(["a", "c"]))).toEqual({ total: 2, done: 1, left: 1 });
    expect(reviewProgress([["a", "b"], ["c"]], new Set(["a", "b", "c"]))).toEqual({ total: 2, done: 2, left: 0 });
    expect(reviewProgress([], new Set())).toEqual({ total: 0, done: 0, left: 0 });
  });
  it("ignores anything unexpected in storage", () => {
    expect(parseReviewed('["a",1,null,"a","b"]')).toEqual(["a", "b"]);
    expect(parseReviewed("not json")).toEqual([]);
    expect(parseReviewed('{"a":1}')).toEqual([]);
  });
});

describe("the Results shelf", () => {
  it("leaves out a result that is already under Needs attention", () => {
    const ids = (list: ReturnType<typeof resultsShelf>) => list.flatMap((g) => g.items.map((i) => i.id));
    expect(ids(attentionShelf(groups))).toContain("risk");
    expect(ids(resultsShelf(groups))).not.toContain("risk");
    expect(ids(resultsShelf(groups))).toContain("midres");
  });
});
