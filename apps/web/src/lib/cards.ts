/**
 * Vetted first-aid cards + an "is this first aid at all?" detector.
 *
 * Each card step is a verbatim sentence from the WHO-ICRC Basic Emergency Care workbook, and its
 * PDF page was located automatically by scripts/lock-cards.mjs (no hand-typed citations).
 * A question is matched to a card by embedding similarity to the card's example phrasings.
 * Questions closer to the non-first-aid examples below (law, police, insurance, vehicles,
 * general knowledge) are declined, with a pointer to the right screen where one exists.
 */
import fs from "node:fs";
import path from "node:path";
import { dot, embed } from "./embed";

export type Card = { id: string; title: string; examples: string[]; steps: { text: string; page: number }[]; note?: string };

/** Things people ask at a crash that are NOT first aid. */
const OFF_TOPIC: { kind: "legal" | "other"; q: string }[] = [
  { kind: "legal", q: "will the police trouble me if I help" },
  { kind: "legal", q: "how do I register a police complaint" },
  { kind: "legal", q: "do I need a lawyer" },
  { kind: "legal", q: "can I be sued for helping" },
  { kind: "legal", q: "what is the penalty or challan for a traffic offence" },
  { kind: "legal", q: "how do I claim insurance for the vehicle damage" },
  { kind: "legal", q: "compensation for road accident victims" },
  { kind: "legal", q: "driving licence and registration rules" },
  { kind: "other", q: "speed limit and traffic rules" },
  { kind: "other", q: "which vehicle should I buy" },
  { kind: "other", q: "how to repair the bike or car" },
  { kind: "other", q: "general knowledge question" },
  { kind: "other", q: "sports, movies, weather or news" },
  { kind: "other", q: "maths or homework question" },
  { kind: "other", q: "cooking recipe" },
  { kind: "other", q: "write a story or poem" },
];

export const CARD_MIN = 0.5; // calibrated on eval/questions.json only

type Bank = { cards: Card[]; cardVecs: { card: number; v: Float32Array }[]; offVecs: { kind: string; v: Float32Array }[] };
let bank: Promise<Bank> | null = null;

export function loadCards(): Card[] {
  const file = path.join(process.cwd(), "data", "cards.json");
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : [];
}

async function getBank(): Promise<Bank> {
  bank ??= (async () => {
    const cards = loadCards();
    const ex = cards.flatMap((c, i) => [c.title, ...c.examples].map((q) => ({ card: i, q })));
    const [ev, ov] = await Promise.all([embed(ex.map((e) => e.q)), embed(OFF_TOPIC.map((o) => o.q))]);
    return {
      cards,
      cardVecs: ex.map((e, i) => ({ card: e.card, v: ev[i] })),
      offVecs: OFF_TOPIC.map((o, i) => ({ kind: o.kind, v: ov[i] })),
    };
  })();
  return bank;
}

export type Route =
  | { kind: "card"; card: Card; score: number }
  | { kind: "off_topic"; legal: boolean; score: number }
  | { kind: "search"; cardScore: number; offScore: number };

export async function route(qv: Float32Array): Promise<Route> {
  const b = await getBank();
  let best = -1, bestCard = -1;
  for (const { card, v } of b.cardVecs) {
    const s = dot(v, qv);
    if (s > best) { best = s; bestCard = card; }
  }
  let off = -1, offKind = "other";
  for (const { kind, v } of b.offVecs) {
    const s = dot(v, qv);
    if (s > off) { off = s; offKind = kind; }
  }
  if (off > best && off >= 0.3) return { kind: "off_topic", legal: offKind === "legal", score: off };
  if (best >= CARD_MIN) return { kind: "card", card: b.cards[bestCard], score: best };
  return { kind: "search", cardScore: best, offScore: off };
}
