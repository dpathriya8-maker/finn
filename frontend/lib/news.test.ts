import { describe, expect, it } from "vitest";
import { matchNews, parseNewsFollow, topSources, type NewsItem } from "@/lib/news";

const item = (headline: string, source: string, time: string, tags: NewsItem["tags"]): NewsItem => ({ headline, source, time, link: `https://x.test/${headline}`, tags });
const ITEMS = [
  item("a", "Mint", "2026-11-20T00:00:00Z", [{ kind: "company", id: "HAL" }]),
  item("b", "Reuters", "2026-11-25T00:00:00Z", [{ kind: "topic", id: "rbi" }]),
  item("c", "Mint", "2026-11-26T00:00:00Z", [{ kind: "person", id: "Jane Roe" }]),
];
const none = { companies: [], people: [] };

describe("matchNews", () => {
  it("returns nothing when nothing is followed", () => {
    expect(matchNews(ITEMS, none, { topics: [], sources: [] })).toEqual([]);
  });
  it("matches company, topic and person, newest first", () => {
    const out = matchNews(ITEMS, { companies: ["HAL"], people: ["jane roe"] }, { topics: ["rbi"], sources: [] });
    expect(out.map((i) => i.headline)).toEqual(["c", "b", "a"]);
  });
  it("counts invested companies and limits by followed sources", () => {
    const out = matchNews(ITEMS, { companies: [], people: ["Jane Roe"] }, { topics: ["rbi"], sources: ["mint"] }, ["HAL"]);
    expect(out.map((i) => i.headline)).toEqual(["c", "a"]);
  });
});

describe("helpers", () => {
  it("ignores bad stored data", () => {
    expect(parseNewsFollow("nope")).toEqual({ topics: [], sources: [] });
    expect(parseNewsFollow('{"topics":["rbi",3],"sources":"x"}')).toEqual({ topics: ["rbi"], sources: [] });
  });
  it("ranks sources by count", () => {
    expect(topSources(ITEMS, 1)).toEqual(["Mint"]);
  });
});
