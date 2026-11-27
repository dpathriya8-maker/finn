import { describe, expect, it } from "vitest";
import { resolveTheme } from "@/lib/theme";
import { THEME_KEY, THEME_SCRIPT } from "@/lib/themeBoot";

function run(stored: string | null, systemDark: boolean, blocked = false): string {
  let theme = "";
  const document = { documentElement: { setAttribute: (_: string, value: string) => (theme = value) } };
  const localStorage = {
    getItem: (key: string) => {
      if (blocked) throw new Error("blocked");
      return key === THEME_KEY ? stored : null;
    },
  };
  const matchMedia = () => ({ matches: systemDark });
  new Function("document", "localStorage", "matchMedia", THEME_SCRIPT)(document, localStorage, matchMedia);
  return theme;
}

describe("light or dark", () => {
  it("is light by default and follows the device on a first visit", () => {
    expect(resolveTheme(null, false)).toBe("light");
    expect(resolveTheme(null, true)).toBe("dark");
  });
  it("keeps the reader's choice over the device, and ignores anything else in storage", () => {
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
    expect(resolveTheme("purple", false)).toBe("light");
  });
  it("the script that runs before the first paint follows the same rule, even with storage blocked", () => {
    for (const stored of [null, "light", "dark", "purple"]) {
      for (const systemDark of [false, true]) expect(run(stored, systemDark)).toBe(resolveTheme(stored, systemDark));
    }
    expect(run("light", true, true)).toBe("dark");
  });
});
