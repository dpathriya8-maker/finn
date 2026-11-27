import { afterEach, describe, expect, it, vi } from "vitest";
import { presetAnswer, presetQuestions, resolveDemoMode, type AskSnapshot } from "@/lib/demo";

function store(initial: Record<string, string> = {}) {
  const data = { ...initial };
  return { getItem: (k: string) => data[k] ?? null, setItem: (k: string, v: string) => void (data[k] = v), data };
}

describe("resolveDemoMode", () => {
  it("follows the build default with no override", () => {
    expect(resolveDemoMode("", store(), true)).toBe(true);
    expect(resolveDemoMode("", store(), false)).toBe(false);
  });
  it("lets ?live=1 and ?demo=1 win, and remembers the choice for the tab", () => {
    const s = store();
    expect(resolveDemoMode("?live=1", s, true)).toBe(false);
    expect(resolveDemoMode("", s, true)).toBe(false); // a later page without the flag keeps live
    expect(resolveDemoMode("?symbol=HAL&demo=1", s, false)).toBe(true);
    expect(resolveDemoMode("", s, false)).toBe(true);
  });
  it("still works when storage is blocked", () => {
    const blocked = { getItem: () => { throw new Error("no"); }, setItem: () => { throw new Error("no"); } };
    expect(resolveDemoMode("?live=1", blocked, true)).toBe(false);
    expect(resolveDemoMode("", blocked, true)).toBe(true);
  });
});

const snap: AskSnapshot = {
  schema: 1,
  capturedAt: "2026-11-27T07:48:50+00:00",
  answers: { HAL: { "What is their capex plan?": { question: "q", status: "not_found", answer: null, citations: [], passages: [], note: "", documents: [] } } },
};

describe("captured answers", () => {
  it("lists and finds only what was captured", () => {
    expect(presetQuestions(snap, "HAL")).toEqual(["What is their capex plan?"]);
    expect(presetQuestions(snap, "ITC")).toEqual([]);
    expect(presetQuestions(null, "HAL")).toEqual([]);
    expect(presetAnswer(snap, "HAL", "What is their capex plan? ")?.status).toBe("not_found");
    expect(presetAnswer(snap, "HAL", "Something else")).toBeNull();
  });
});

describe("askDocuments", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });
  async function load(fetchImpl: (url: string) => Promise<Response>, api = "http://engine.test") {
    vi.resetModules();
    vi.stubEnv("NEXT_PUBLIC_API_URL", api);
    vi.stubGlobal("fetch", vi.fn(fetchImpl));
    return import("@/lib/researchApi");
  }
  const json = (body: unknown, status = 200) => Promise.resolve(new Response(JSON.stringify(body), { status }));
  const asSnapshot = (url: string) => (url.includes("/demo/ask.json") ? json(snap) : Promise.reject(new TypeError("down")));

  it("demo mode answers a captured question without calling the engine", async () => {
    const { askDocuments } = await load(asSnapshot);
    const out = await askDocuments("HAL", "What is their capex plan?", true);
    expect(out).toMatchObject({ kind: "result", fromSnapshot: true });
    expect(vi.mocked(fetch).mock.calls.some(([u]) => String(u) === "http://engine.test/ask")).toBe(false);
  });
  it("demo mode says a custom question needs live mode when the engine is unreachable", async () => {
    const { askDocuments } = await load(asSnapshot);
    expect(await askDocuments("HAL", "something custom here", true)).toEqual({ kind: "needs-live" });
  });
  it("live mode falls back to the captured answer when the engine is unreachable", async () => {
    const { askDocuments } = await load(asSnapshot);
    expect(await askDocuments("HAL", "What is their capex plan?", false)).toMatchObject({ kind: "result", fromSnapshot: true });
  });
  it("live mode with nothing captured reports the engine as unreachable", async () => {
    const { askDocuments } = await load(asSnapshot);
    expect(await askDocuments("HAL", "something custom here", false)).toEqual({ kind: "unreachable" });
  });
  it("live mode uses the engine's answer when it answers", async () => {
    const live = { ...snap.answers.HAL["What is their capex plan?"], status: "answered", answer: "live" };
    const { askDocuments } = await load((u) => (u.includes("/demo/ask.json") ? json(snap) : json(live)));
    const out = await askDocuments("HAL", "What is their capex plan?", false);
    expect(out).toMatchObject({ kind: "result", result: { answer: "live" } });
    expect((out as { fromSnapshot?: boolean }).fromSnapshot).toBeUndefined();
  });
});
