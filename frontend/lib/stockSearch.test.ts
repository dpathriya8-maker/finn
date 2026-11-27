import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { searchStocks, type EquityFile } from "@/lib/stockSearch";

const { companies } = JSON.parse(readFileSync(new URL("../public/nse-equities.json", import.meta.url), "utf-8")) as EquityFile;
const symbols = (q: string) => searchStocks(companies, q).map(([symbol]) => symbol);

describe("searching NSE's list", () => {
  it("has the whole list, not a short one", () => {
    expect(companies.length).toBeGreaterThan(2000);
  });
  it("finds by symbol and by name, the exact symbol first", () => {
    expect(symbols("itc")[0]).toBe("ITC");
    expect(symbols("titan")).toContain("TITAN");
    expect(symbols("reliance industries")[0]).toBe("RELIANCE");
  });
  it("forgives a typo", () => {
    expect(symbols("infosis")).toContain("INFY");
  });
  it("says nothing for nothing, and invents no company", () => {
    expect(symbols("")).toEqual([]);
    expect(symbols("zzzzqqqq")).toEqual([]);
  });
});
