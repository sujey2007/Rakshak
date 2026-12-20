/** Print routing signals on the DEV set only (eval/questions.json) to pick thresholds. npx tsx scripts/calibrate.ts */
import fs from "node:fs";
import path from "node:path";
import { getRetriever } from "../src/lib/rag";
import { route } from "../src/lib/cards";
const set = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "eval", "questions.json"), "utf8"));
(async () => {
  const r = getRetriever();
  const all = [...set.answerable.map((x: { q: string }) => ["answer", x.q]), ...set.refuse.map((q: string) => ["refuse", q])];
  for (const [k, q] of all) {
    const s = await r.search(q); const rt = await route(s.qv!);
    const info = rt.kind === "card" ? `card:${rt.card.id} ${rt.score.toFixed(2)}` : rt.kind === "off_topic" ? `OFF ${rt.score.toFixed(2)}` : `search card=${rt.cardScore.toFixed(2)} off=${rt.offScore.toFixed(2)} cos=${s.maxCos.toFixed(2)}`;
    console.log(k.padEnd(7), info.padEnd(40), q);
  }
})();
