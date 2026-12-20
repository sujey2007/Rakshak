import { NextResponse } from "next/server";
import { answer } from "@/lib/rag";
import { store, updateIncident } from "@/lib/incidents";

export async function POST(req: Request) {
  const { question, language = "en", incident_id } = await req.json();
  if (!question || typeof question !== "string")
    return NextResponse.json({ error: "question is required" }, { status: 400 });
  const res = await answer(question.slice(0, 500), language);
  if (incident_id && store.incidents.has(incident_id) && res.status === "ok")
    updateIncident(incident_id, { stages: ["aid_started"] });
  return NextResponse.json(res);
}
