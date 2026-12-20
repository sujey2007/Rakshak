import { NextResponse } from "next/server";
import { getRetriever } from "@/lib/rag";
import { llmAvailable } from "@/lib/llm";
import { HOSPITALS } from "@/lib/routing";

export function GET() {
  const r = getRetriever();
  return NextResponse.json({
    guidelines_indexed: r.chunks.length,
    documents: [...new Set(r.chunks.map((c) => c.doc))],
    answer_mode: llmAvailable() ? "llm" : "extractive",
    hospitals: HOSPITALS.length,
  });
}
