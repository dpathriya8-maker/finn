import { describe, expect, it } from "vitest";
import { creditsLeft, followKey, isCollegeEmail, LIMITS, parseSubscription, withinLimit } from "@/lib/plan";

const set = (n: number) => new Set(Array.from({ length: n }, (_, i) => `S${i}`));

describe("plan limits", () => {
  it("are 4, 15 and unlimited stocks; 5, 25 and unlimited follows; 3, 25 and unlimited questions", () => {
    expect([LIMITS.free.stocks, LIMITS.plus.stocks, LIMITS.pro.stocks]).toEqual([4, 15, Infinity]);
    expect([LIMITS.free.follows, LIMITS.plus.follows, LIMITS.pro.follows]).toEqual([5, 25, Infinity]);
    expect([LIMITS.free.questions, LIMITS.plus.questions, LIMITS.pro.questions]).toEqual([3, 25, Infinity]);
    expect([LIMITS.free.customLines, LIMITS.plus.customLines, LIMITS.pro.customLines]).toEqual([false, true, true]);
  });
  it("stop the 5th stock on Free, always allow one already added, and never stop Pro", () => {
    expect(withinLimit(set(3), "NEW", LIMITS.free.stocks)).toBe(true);
    expect(withinLimit(set(4), "NEW", LIMITS.free.stocks)).toBe(false);
    expect(withinLimit(set(4), "S1", LIMITS.free.stocks)).toBe(true);
    expect(withinLimit(set(500), "NEW", LIMITS.pro.stocks)).toBe(true);
  });
  it("keep follow kinds apart", () => {
    expect(followKey("companies", "ITC")).not.toBe(followKey("topics", "ITC"));
  });
});

describe("expert session credits", () => {
  it("are none on Free, one explain session on Plus, one of each on Pro", () => {
    expect(creditsLeft("free", "2026-11", {}, "2026-11", "explain")).toBe(0);
    expect(creditsLeft("plus", "2026-11", {}, "2026-11", "explain")).toBe(1);
    expect(creditsLeft("plus", "2026-11", {}, "2026-11", "review")).toBe(0);
    expect(creditsLeft("pro", "2026-11", {}, "2026-11", "review")).toBe(1);
  });
  it("are used up, and an unused one rolls over for one month, across a new year too", () => {
    expect(creditsLeft("plus", "2026-11", { "2026-11": { explain: 1 } }, "2026-11", "explain")).toBe(0);
    expect(creditsLeft("plus", "2026-11", {}, "2026-12", "explain")).toBe(2);
    expect(creditsLeft("plus", "2026-11", { "2026-11": { explain: 1 } }, "2026-12", "explain")).toBe(1);
    expect(creditsLeft("plus", "2026-12", {}, "2027-01", "explain")).toBe(2);
    expect(creditsLeft("plus", "2026-10", {}, "2026-12", "explain")).toBe(2); // not 3: one month only
  });
});

describe("the stored plan", () => {
  const now = new Date("2026-11-28T10:00:00+05:30");
  it("reads the old Pro flag, ends a trial, and treats anything else as Free", () => {
    expect(parseSubscription("pro", now).tier).toBe("pro");
    expect(parseSubscription(JSON.stringify({ tier: "pro", since: "2026-11", trialEnds: now.getTime() - 1 }), now).tier).toBe("free");
    expect(parseSubscription(JSON.stringify({ tier: "plus", since: "2026-11" }), now).tier).toBe("plus");
    expect(parseSubscription("nonsense", now).tier).toBe("free");
    expect(parseSubscription(null, now).tier).toBe("free");
  });
  it("accepts only a college address for the student plan", () => {
    expect(isCollegeEmail("a@college.ac.in")).toBe(true);
    expect(isCollegeEmail("a@uni.edu")).toBe(true);
    expect(isCollegeEmail("a@example.com")).toBe(false);
    expect(isCollegeEmail("not an email")).toBe(false);
  });
});
