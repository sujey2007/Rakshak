/**
 * Retrieval-augmented first-aid answers, grounded ONLY in indexed guideline PDFs.
 *
 * PDF -> page text -> overlapping word windows (each keeps file + page) -> BM25 index
 * (pure TypeScript, works offline) -> top-k passages -> answer.
 *
 * Pipeline: question -> on-device embedding ->
 *   1. "Is this first aid?" detector: legal / police / general questions are declined.
 *   2. Vetted card: if the question matches one of the WHO-sourced first-aid cards (data/cards.json).
 *   3. Hybrid search (BM25 + embeddings) over the whole manual, with sentence extraction.
 *
 * Answer modes
 *   card       : verbatim WHO steps from a vetted card, each with its PDF page.
 *   llm        : Gemini or Ollama rewrites the retrieved passages into short steps, citing [n].
 *   extractive : no LLM configured. The most relevant sentences are quoted verbatim and cited.
 *                Nothing is generated, so nothing can be invented.
 * When confidence is low the assistant refuses instead of guessing.
 */
import fs from "node:fs";
import path from "node:path";
import { grounded, llmAvailable } from "./llm";
import { dot, embed } from "./embed";
import { route } from "./cards";

export type Chunk = { id: number; doc: string; file: string; page: number; section: string; text: string };
export type Source = { n: number; doc: string; section: string; page: number; excerpt: string; score: number };
export type Step = { text: string; cite: number };
export type Answer =
  | { status: "ok"; mode: "card" | "llm" | "extractive"; title?: string; note?: string; steps: Step[]; sources: Source[] }
  | { status: "refused" | "no_index"; message: string; legal?: boolean; steps: []; sources: [] };

const STOP = new Set(
  `a an and are as at be been but by can do does for from has have he her his how i if in into is it its me my no not
  of on or our she should so than that the their them then there these they this to too was we were what when where
  which who will with you your about after before while also any all may might must up out more most very`.split(/\s+/),
);

// Everyday words a bystander uses -> the vocabulary the guidelines use.
const SYNONYMS: Record<string, string[]> = {
  bleeding: ["haemorrhage", "direct pressure", "wound"],
  bleed: ["haemorrhage", "direct pressure", "wound"],
  blood: ["haemorrhage", "direct pressure"],
  helmet: ["cervical spine", "immobilize", "neck"],
  neck: ["cervical spine", "immobilize"],
  spine: ["cervical", "immobilize", "log roll"],
  move: ["log roll", "immobilize", "spine"],
  water: ["food drink mouth"],
  drink: ["food drink mouth"],
  eat: ["food drink mouth"],
  unconscious: ["unresponsive", "recovery position", "airway"],
  breathing: ["airway", "recovery position"],
  bike: ["motorcycle"],
  crash: ["trauma", "injury"],
  broken: ["fracture", "splint", "immobilization"],
  bone: ["fracture", "splint"],
  leg: ["limb", "extremity"],
  arm: ["limb", "extremity"],
  burn: ["burn", "cool"],
  cpr: ["chest compression", "resuscitation"],
  food: ["food drink mouth"],
  choking: ["choking", "airway obstruction", "back blows", "abdominal thrusts"],
  choke: ["choking", "airway obstruction", "back blows", "abdominal thrusts"],
  cold: ["hypothermia", "warm", "blanket", "wet clothing"],
  shivering: ["hypothermia", "warm", "blanket"],
  stuck: ["penetrating", "foreign body", "object", "impaled"],
  object: ["penetrating", "foreign body"],
};

/** Steps a bystander cannot or must not do. Kept out of bystander answers. */
const CLINICAL = /\b(IV|intravenous|cannula|cannulae|oxytocin|antibiotic|glucose|intubat\w*|needle|suction\w*|oxygen|bag-valve|catheter|mg|dose|doses|bolus|litre|nasopharyngeal|oropharyngeal|OPA|NPA|decompression|tetanus|ketamine|morphine|analgesi\w*|blood transfusion|X-ray|ultrasound|surgeon|SpO2|monitor|reduce|reduction|re-align\w*|realign\w*|straighten|backboard|capillary refill|perfusion|pulses?|palpat\w*|handover|specialist|surgical|debridement|warm IV|IV fluids)\b/i;
const HEADING = /^(?:[A-Z][A-Z0-9&:,/()'-]+\s+){2,}/; // leading ALL-CAPS heading run glued to a sentence
const OBSTETRIC = /\b(postpartum|pregnan\w*|uterus|uterine|vaginal|deliver\w*|obstetric)\b/i;
const ACTION = /^(apply|press|hold|keep|place|put|do not|don't|never|if|call|turn|cover|cool|stop|support|tie|wrap|check|ensure|position|immobili[sz]e|maintain|remove|leave|use|lay|tilt|open|reassess|elevate|pack)\b/i;

// Confidence thresholds, calibrated on eval/questions.json (dev set) with scripts/calibrate.ts.
export const MIN_SCORE = 8.0;   // BM25 cut-off, used only if the embedding model is unavailable
export const COS_MIN = 0.37;    // dev set: off-topic max 0.32, first-aid min 0.42 -> midpoint
export const SENT_MIN = 0.3;    // a sentence must be at least this close to the question

export function tokenize(text: string): string[] {
  const out: string[] = [];
  for (let t of text.toLowerCase().match(/[a-z0-9]+/g) ?? []) {
    if (t.length < 2 || STOP.has(t)) continue;
    if (t.length > 4 && t.endsWith("s")) t = t.slice(0, -1);
    out.push(t);
  }
  return out;
}

function expand(q: string[]): string[] {
  const out = [...q];
  for (const t of q) for (const s of SYNONYMS[t] ?? []) out.push(...tokenize(s));
  return out;
}

type Hit = { score: number; bm: number; cos: number; chunk: Chunk };

export class Retriever {
  readonly chunks: Chunk[];
  private docs: string[][];
  private tf: Map<string, number>[];
  private idf = new Map<string, number>();
  private avgdl: number;
  private vecs: Float32Array[] | null;

  constructor(chunks: (Chunk & { vec?: number[] })[]) {
    this.chunks = chunks.map(({ vec: _v, ...c }) => c); // eslint-disable-line @typescript-eslint/no-unused-vars
    this.vecs = chunks.length && chunks.every((c) => c.vec) ? chunks.map((c) => Float32Array.from(c.vec!)) : null;
    this.docs = chunks.map((c) => tokenize(c.text));
    this.tf = this.docs.map((d) => {
      const m = new Map<string, number>();
      for (const t of d) m.set(t, (m.get(t) ?? 0) + 1);
      return m;
    });
    this.avgdl = this.docs.reduce((a, d) => a + d.length, 0) / Math.max(this.docs.length, 1);
    const df = new Map<string, number>();
    for (const d of this.docs) for (const t of new Set(d)) df.set(t, (df.get(t) ?? 0) + 1);
    const n = this.docs.length;
    for (const [t, v] of df) this.idf.set(t, Math.log(1 + (n - v + 0.5) / (v + 0.5)));
  }

  get ready() {
    return this.chunks.length > 0;
  }

  get semantic() {
    return this.vecs !== null;
  }

  private bm25(query: string, k1 = 1.5, b = 0.75): number[] {
    const q = expand(tokenize(query));
    return this.tf.map((tf, i) => {
      const dl = this.docs[i].length;
      let s = 0;
      for (const t of q) {
        const f = tf.get(t);
        if (f) s += (this.idf.get(t) ?? 0) * ((f * (k1 + 1)) / (f + k1 * (1 - b + (b * dl) / this.avgdl)));
      }
      return s;
    });
  }

  /**
   * Hybrid search: BM25 (exact terms) fused with embedding similarity (meaning) by reciprocal
   * rank fusion. Returns the fused top-k plus the best raw scores, used as confidence signals.
   */
  async search(query: string, k = 4): Promise<{ hits: Hit[]; maxBm: number; maxCos: number; qv: Float32Array | null }> {
    const obstetricQuery = OBSTETRIC.test(query);
    const allowed = (i: number) => obstetricQuery || !OBSTETRIC.test(this.chunks[i].text); // crash context
    const bm = this.bm25(query);
    let cos: number[] = bm.map(() => 0);
    let qv: Float32Array | null = null;
    if (this.vecs) {
      try {
        qv = (await embed([query]))[0];
        cos = this.vecs.map((v) => dot(v, qv!));
      } catch {
        qv = null; // model unavailable: fall back to keyword search only
      }
    }
    const idx = this.chunks.map((_, i) => i).filter(allowed);
    const rankOf = (arr: number[]) => {
      const r = new Map<number, number>();
      [...idx].sort((a, b) => arr[b] - arr[a]).forEach((i, pos) => r.set(i, pos));
      return r;
    };
    const rb = rankOf(bm), rc = rankOf(cos);
    const fused = idx.map((i) => ({
      i, score: 1 / (60 + rb.get(i)!) + (qv ? 1 / (60 + rc.get(i)!) : 0),
    })).sort((a, b) => b.score - a.score);
    return {
      hits: fused.slice(0, k).map(({ i, score }) => ({ score, bm: bm[i], cos: cos[i], chunk: this.chunks[i] })),
      maxBm: Math.max(0, ...idx.map((i) => bm[i])),
      maxCos: Math.max(0, ...idx.map((i) => cos[i])),
      qv,
    };
  }
}

let cached: Retriever | null = null;
export function getRetriever(): Retriever {
  if (!cached) {
    const file = path.join(process.cwd(), "data", "index.json");
    const chunks = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")).chunks : [];
    cached = new Retriever(chunks);
  }
  return cached;
}

/** Sentences a bystander could act on, from the retrieved passages. */
function candidates(hits: Hit[]) {
  const out: { text: string; cite: number; rank: number; action: boolean }[] = [];
  hits.forEach(({ chunk }, rank) => {
    for (let s of chunk.text.split(/(?<=[.!?])\s+|\s+[•–]\s+/)) {
      s = s.replace(/^[\s•–-]+/, "").replace(HEADING, "").replace(/\s*\[See [A-Z ]+\]/g, "").trim();
      const words = s.split(/\s+/).length;
      if (words < 5 || words > 38) continue;
      if (s.endsWith("?") || /_{3,}|\b[A-D]\.\s|\bpage \d+/i.test(s) || !/^[A-Z]/.test(s)) continue; // questions, quizzes, captions
      if (s === s.toUpperCase()) continue; // shouted headings / "REMEMBER:" banners
      if (CLINICAL.test(s) || OBSTETRIC.test(s)) continue; // bystander-safe steps only
      out.push({ text: s, cite: rank + 1, rank, action: ACTION.test(s) });
    }
  });
  return out;
}

function pick(scored: { text: string; cite: number; score: number; action: boolean }[]): Step[] {
  const actions = scored.filter((c) => c.action);
  const pool = actions.length >= 2 ? actions : scored; // prefer instructions when there are enough
  pool.sort((a, b) => b.score - a.score);
  const seen = new Set<string>();
  const steps: Step[] = [];
  for (const c of pool) {
    const key = c.text.slice(0, 50).toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    steps.push({ text: c.text, cite: c.cite });
    if (steps.length === 4) break;
  }
  return steps;
}

/** Semantic sentence selection: closest in meaning to the question, instructions first. */
async function extractiveSemantic(question: string, qv: Float32Array, hits: Hit[]): Promise<Step[]> {
  const cands = candidates(hits);
  if (!cands.length) return [];
  const vecs = await embed(cands.map((c) => c.text));
  const q = new Set(expand(tokenize(question)));
  const scored = cands
    .map((c, i) => {
      const overlap = Math.min(tokenize(c.text).filter((t) => q.has(t)).length, 3);
      return { ...c, sim: dot(vecs[i], qv), score: dot(vecs[i], qv) + (c.action ? 0.06 : 0) + 0.02 * overlap - 0.015 * c.rank };
    })
    .filter((c) => c.sim >= SENT_MIN);
  return pick(scored);
}

/** Keyword sentence selection, used when the embedding model is unavailable. */
function extractiveLexical(question: string, hits: Hit[]): Step[] {
  const q = new Set(expand(tokenize(question)));
  const scored = candidates(hits)
    .map((c) => ({ ...c, overlap: tokenize(c.text).filter((t) => q.has(t)).length }))
    .filter((c) => c.overlap >= (c.action ? 1 : 2))
    .map((c) => ({ ...c, score: c.overlap + (c.action ? 2 : 0) - c.rank * 0.6 }));
  return pick(scored);
}

function cardAnswer(card: import("./cards").Card): Answer {
  const pages = [...new Set(card.steps.map((s) => s.page))];
  const doc = getRetriever().chunks[0]?.doc ?? "WHO-ICRC Basic Emergency Care";
  const sources: Source[] = pages.map((page, i) => ({
    n: i + 1, doc, section: "", page, score: 1,
    excerpt: card.steps.filter((s) => s.page === page).map((s) => s.text).join(" "),
  }));
  return {
    status: "ok", mode: "card", title: card.title, note: card.note, sources,
    steps: card.steps.map((s) => ({ text: s.text, cite: pages.indexOf(s.page) + 1 })),
  };
}

const REFUSAL = "I can't find this in the WHO guidelines, so I won't guess. Call 108 and follow the dispatcher.";

export async function answer(question: string, language = "en", r = getRetriever()): Promise<Answer> {
  if (!r.ready)
    return { status: "no_index", steps: [], sources: [], message: "No guidelines are indexed yet. Run `npm run ingest`." };
  const { hits, maxBm, maxCos, qv } = await r.search(question, 4);
  if (qv) {
    const rt = await route(qv);
    if (rt.kind === "off_topic")
      return {
        status: "refused", steps: [], sources: [], legal: rt.legal,
        message: rt.legal
          ? "That's a legal question, not first aid. See the Good Samaritan screen: helpers are protected by Sec. 134A of the Motor Vehicles Act."
          : "That isn't a first-aid question, so I won't answer it. If someone is hurt, call 108.",
      };
    if (rt.kind === "card") return cardAnswer(rt.card);
  }
  const confident = qv ? maxCos >= COS_MIN : maxBm >= MIN_SCORE;
  if (!hits.length || !confident) return { status: "refused", steps: [], sources: [], message: REFUSAL };
  const sources: Source[] = hits.map((h, i) => ({
    n: i + 1, doc: h.chunk.doc, section: h.chunk.section ?? "", page: h.chunk.page,
    excerpt: h.chunk.text.slice(0, 600), score: +(qv ? h.cos : h.bm).toFixed(3),
  }));
  let mode: "llm" | "extractive" = "extractive";
  let steps: Step[] | null = null;
  if (llmAvailable()) {
    steps = await grounded(question, sources, language);
    if (steps) mode = "llm";
  }
  if (!steps) steps = qv ? await extractiveSemantic(question, qv, hits) : extractiveLexical(question, hits);
  if (!steps.length)
    return { status: "refused", steps: [], sources: [], message: "The guidelines don't give a clear instruction for this. Call 108." };
  const used = new Set(steps.map((s) => s.cite));
  return { status: "ok", mode, steps, sources: sources.filter((s) => used.has(s.n)) };
}
