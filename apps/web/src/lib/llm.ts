/**
 * Optional LLM layer: only rephrases retrieved passages into short steps.
 * Configure ONE in .env.local:
 *   GEMINI_API_KEY=...          (model: GEMINI_MODEL, default gemini-2.0-flash)
 *   OLLAMA_MODEL=llama3.1:8b    (OLLAMA_URL, default http://localhost:11434)
 * With neither, the app runs in extractive mode (verbatim, cited guideline sentences).
 */
import type { Source, Step } from "./rag";

const LANG: Record<string, string> = { en: "English", ta: "Tamil", hi: "Hindi" };

export const llmAvailable = () => Boolean(process.env.GEMINI_API_KEY || process.env.OLLAMA_MODEL);

const prompt = (q: string, sources: Source[], lang: string) => `You are a first-aid assistant for bystanders at a road crash in India.
Answer ONLY from the numbered WHO guideline passages below. Do not add anything they do not say.
If they do not answer the question, reply exactly: NOT_FOUND
Write at most 4 short imperative steps in ${LANG[lang] ?? "English"}, for a person with no medical training.
Return JSON only: {"steps":[{"text":"...","cite":1}]} where cite is the number of the passage that supports the step.

Question: ${q}

Passages:
${sources.map((s) => `[${s.n}] (${s.doc}, PDF p.${s.page}) ${s.excerpt}`).join("\n\n")}`;

async function complete(text: string): Promise<string> {
  if (process.env.GEMINI_API_KEY) {
    const model = process.env.GEMINI_MODEL ?? "gemini-2.0-flash";
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`,
      { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contents: [{ parts: [{ text }] }], generationConfig: { temperature: 0 } }),
        signal: AbortSignal.timeout(20000) },
    );
    const j = await res.json();
    return j.candidates[0].content.parts[0].text;
  }
  const res = await fetch(`${process.env.OLLAMA_URL ?? "http://localhost:11434"}/api/generate`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model: process.env.OLLAMA_MODEL, prompt: text, stream: false, options: { temperature: 0 } }),
    signal: AbortSignal.timeout(90000),
  });
  return (await res.json()).response;
}

export async function grounded(q: string, sources: Source[], lang: string): Promise<Step[] | null> {
  try {
    const out = await complete(prompt(q, sources, lang));
    if (out.includes("NOT_FOUND")) return null;
    const m = out.match(/\{[\s\S]*\}/);
    if (!m) return null;
    const valid = new Set(sources.map((s) => s.n));
    const steps = (JSON.parse(m[0]).steps ?? []).filter(
      (s: Step) => s && typeof s.text === "string" && valid.has(s.cite),
    );
    return steps.length ? steps.slice(0, 4) : null;
  } catch {
    return null; // network or model failure -> caller falls back to extractive mode
  }
}
