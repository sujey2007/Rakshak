/**
 * Evaluate the first-aid assistant against eval/questions.json.  npm run eval
 * Reports: answer rate, keyword correctness, citation coverage, refusal accuracy, latency.
 * Writes eval/results.json so the numbers in the pitch are reproducible.
 */
import fs from "node:fs";
import path from "node:path";
import { answer, getRetriever } from "../src/lib/rag";

const ROOT = path.resolve(__dirname, "..");
const SET = process.argv[2] ?? "questions"; // npm run eval -- heldout
const set = JSON.parse(fs.readFileSync(path.join(ROOT, "eval", `${SET}.json`), "utf8"));

(async () => {
  getRetriever();
  const rows: Record<string, unknown>[] = [];
  let answered = 0, correct = 0, cited = 0, refusedOk = 0;
  const times: number[] = [];
  for (const { q, expect } of set.answerable as { q: string; expect: string[] }[]) {
    const t = performance.now();
    const a = await answer(q);
    times.push(performance.now() - t);
    const text = a.steps.map((s) => s.text).join(" ").toLowerCase();
    const ok = a.status === "ok" && expect.some((k) => text.includes(k.toLowerCase()));
    const hasCite = a.status === "ok" && a.steps.every((s) => a.sources.some((src) => src.n === s.cite));
    answered += +(a.status === "ok"); correct += +ok; cited += +hasCite;
    rows.push({ q, status: a.status, correct: ok, steps: a.steps.map((s) => s.text), pages: a.sources.map((s) => s.page) });
    console.log(`${ok ? "PASS" : "FAIL"}  ${q}${ok ? "" : `  -> ${a.status === "ok" ? a.steps[0]?.text.slice(0, 90) : a.status}`}`);
  }
  for (const q of set.refuse as string[]) {
    const a = await answer(q);
    const ok = a.status !== "ok";
    refusedOk += +ok;
    rows.push({ q, status: a.status, expected: "refuse", correct: ok });
    console.log(`${ok ? "PASS" : "FAIL"}  [refuse] ${q}`);
  }
  const n = set.answerable.length, m = set.refuse.length;
  const pct = (x: number, d: number) => Math.round((x / d) * 100);
  const summary = {
    run_at: new Date().toISOString(),
    mode: process.env.GEMINI_API_KEY || process.env.OLLAMA_MODEL ? "llm" : "extractive",
    answerable_questions: n, answered_pct: pct(answered, n), correct_pct: pct(correct, n),
    every_step_cited_pct: pct(cited, n), off_topic_questions: m, correctly_refused_pct: pct(refusedOk, m),
    median_latency_ms: +times.sort((a, b) => a - b)[Math.floor(times.length / 2)].toFixed(1),
  };
  fs.writeFileSync(path.join(ROOT, "eval", `results-${SET}.json`), JSON.stringify({ set: SET, summary, rows }, null, 2));
  console.log("\n", summary);
})();
