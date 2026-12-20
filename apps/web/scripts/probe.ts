// Quick manual probe of answer quality: npx tsx scripts/probe.ts "question" ["question" ...]
import { answer, getRetriever } from "../src/lib/rag";
(async () => {
  const r = getRetriever();
  for (const q of process.argv.slice(2)) {
    const s = await r.search(q, 3);
    console.log(`\nQ: ${q}\n  best similarity ${s.maxCos.toFixed(2)}, pages ${s.hits.map((h) => h.chunk.page).join(", ")}`);
    const a = await answer(q);
    if (a.status !== "ok") console.log("  ->", a.status, a.message);
    else {
      console.log(`  mode=${a.mode}${a.title ? ` card="${a.title}"` : ""}`);
      a.steps.forEach((st) => console.log(`  [p${a.sources.find((x) => x.n === st.cite)?.page}] ${st.text}`));
    }
  }
})();
