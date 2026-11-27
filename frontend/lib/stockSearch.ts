/** Search NSE's list of listed companies by name or symbol, forgiving a missing letter or a typo. */
export type Listed = readonly [symbol: string, name: string];

export type EquityFile = { source: string; fetched: string; companies: Listed[] };

const words = (text: string) => text.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
const squash = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, "");

/** True when `a` and `b` differ by at most one letter added, dropped, changed or swapped with its neighbour. */
function oneEdit(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i += 1;
  const rest = (x: number, y: number) => a.slice(i + x) === b.slice(i + y);
  return rest(1, 1) || rest(1, 0) || rest(0, 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && rest(2, 2));
}

/** The letters of `q` appear in `text` in order. */
function inOrder(q: string, text: string): boolean {
  let at = 0;
  for (const ch of text) if (ch === q[at]) at += 1;
  return at === q.length;
}

/** Higher is better, 0 is no match. Every word typed must be found. */
function score([symbol, name]: Listed, q: string, typed: string[]): number {
  const sym = squash(symbol);
  const flat = squash(name);
  if (sym === q) return 100;
  if (sym.startsWith(q)) return 90;
  if (flat.startsWith(q)) return 80;
  const parts = words(name);
  if (typed.every((t) => parts.some((p) => p.startsWith(t)))) return 70;
  if (q.length >= 3 && (flat.includes(q) || sym.includes(q))) return 60;
  if (typed.every((t) => t.length >= 4 && parts.some((p) => oneEdit(t, p) || oneEdit(t, p.slice(0, t.length))))) return 40;
  if (q.length >= 4 && flat[0] === q[0] && inOrder(q, flat)) return 20;
  return 0;
}

export function searchStocks(list: readonly Listed[], query: string, limit = 8): Listed[] {
  const q = squash(query);
  if (!q) return [];
  const typed = words(query);
  return list
    .map((company) => ({ company, score: score(company, q, typed) }))
    .filter((hit) => hit.score > 0)
    .sort((a, b) => b.score - a.score || a.company[1].length - b.company[1].length || a.company[0].localeCompare(b.company[0]))
    .slice(0, limit)
    .map((hit) => hit.company);
}
