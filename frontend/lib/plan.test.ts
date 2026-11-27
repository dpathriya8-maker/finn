import { describe, expect, it } from "vitest";
import { followKey, withinLimit } from "@/lib/plan";

const ten = new Set(Array.from({ length: 10 }, (_, i) => `S${i}`));

describe("withinLimit", () => {
  it("lets a Free reader add up to the limit", () => {
    expect(withinLimit(new Set(["A"]), "B", 10, false)).toBe(true);
    expect(withinLimit(new Set(Array.from({ length: 9 }, (_, i) => `S${i}`)), "NEW", 10, false)).toBe(true);
  });
  it("stops the 11th on Free", () => {
    expect(withinLimit(ten, "NEW", 10, false)).toBe(false);
  });
  it("always allows something already added, and anything on Pro", () => {
    expect(withinLimit(ten, "S3", 10, false)).toBe(true);
    expect(withinLimit(ten, "NEW", 10, true)).toBe(true);
  });
  it("keeps follow kinds apart", () => {
    expect(followKey("companies", "ITC")).not.toBe(followKey("topics", "ITC"));
  });
});
