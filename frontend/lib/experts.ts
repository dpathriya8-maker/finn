import { BRAND_NAME } from "@/lib/brand";

/**
 * Sample expert profiles for the Experts tab. Every one is fictional and labelled "Sample profile": no real names, no photos.
 * Nothing here is booked, charged or sent anywhere.
 */
export type Expert = {
  id: string;
  kind: "explain" | "review";
  name: string;
  /** Explain experts: the degree. Review experts: the registration line. A session's price is by kind: TOPUPS in lib/plan. */
  credential: string;
  years: number;
  sessions: number;
  response: string;
  about: string;
};

export const SEBI_BADGE = "SEBI verified · INA000000000 (sample)";

export const EXPERTS: readonly Expert[] = [
  {
    id: "e1",
    kind: "explain",
    name: "Meera K.",
    credential: "M.Com, CFA Level III candidate",
    years: 8,
    sessions: 412,
    response: "Replies within 2 hours",
    about: "Explains quarterly results, concall language and what a filing type means.",
  },
  {
    id: "e2",
    kind: "explain",
    name: "Rohan S.",
    credential: "CA, B.Com",
    years: 11,
    sessions: 689,
    response: "Replies within 1 hour",
    about: "Explains balance sheets, cash flow and accounting terms in plain words.",
  },
  {
    id: "e3",
    kind: "explain",
    name: "Tara N.",
    credential: "MBA Finance",
    years: 5,
    sessions: 203,
    response: "Replies within 4 hours",
    about: "Explains management changes, credit ratings and fund-raise filings.",
  },
  {
    id: "r1",
    kind: "review",
    name: "Vikram D.",
    credential: "Registered Investment Adviser",
    years: 14,
    sessions: 931,
    response: "Replies within 1 day",
    about: "Reviews how your holdings are spread across sectors and what that means for risk.",
  },
  {
    id: "r2",
    kind: "review",
    name: "Anjali P.",
    credential: "Registered Investment Adviser",
    years: 9,
    sessions: 540,
    response: "Replies within 1 day",
    about: "Reviews a portfolio against your goals and time horizon.",
  },
  {
    id: "r3",
    kind: "review",
    name: "Imran H.",
    credential: "Registered Investment Adviser",
    years: 12,
    sessions: 777,
    response: "Replies within 2 days",
    about: "Reviews long-term plans, tax-aware planning and rebalancing questions.",
  },
];

export type Announcement = { id: string; title: string; by: string; when: string };

export const ANNOUNCEMENTS: readonly Announcement[] = [
  { id: "a1", title: "Free session Sat 6 pm: how to read a concall", by: "Meera K.", when: "This Saturday" },
  { id: "a2", title: "Results season: five terms that confuse most readers", by: "Rohan S.", when: "Posted today" },
  { id: "a3", title: "New slots open for portfolio reviews next week", by: "Vikram D.", when: "Posted yesterday" },
];

export const SLOTS = ["Tomorrow, 10:00 am", "Tomorrow, 6:30 pm", "Saturday, 11:00 am", "Saturday, 4:00 pm", "Sunday, 10:30 am"] as const;

export const REVIEW_NOTE = "Delivered by SEBI-registered investment advisers under their own agreement with you.";

export const DISCLAIMER = `Experts explain information. ${BRAND_NAME} does not give investment advice. Views on a portfolio come only from SEBI-registered advisers.`;

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .map((w) => w[0] ?? "")
    .join("")
    .replace(/[^A-Za-z]/g, "")
    .slice(0, 2)
    .toUpperCase();
}

export function expertById(id: string): Expert | undefined {
  return EXPERTS.find((e) => e.id === id);
}
