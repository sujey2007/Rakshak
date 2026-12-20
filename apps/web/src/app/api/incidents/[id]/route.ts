import { NextResponse } from "next/server";
import { store, updateIncident, type Patch } from "@/lib/incidents";
import { mist, sms } from "@/lib/handover";
import { HOSPITALS } from "@/lib/routing";

type Ctx = { params: Promise<{ id: string }> };

function view(id: string) {
  const inc = store.incidents.get(id);
  if (!inc) return null;
  const h = HOSPITALS.find((x) => x.id === inc.hospital);
  return { ...inc, hospital_name: h?.name ?? null, mist: mist(inc), sms: sms(inc, h?.name) };
}

export async function GET(_: Request, { params }: Ctx) {
  const v = view((await params).id);
  return v ? NextResponse.json(v) : NextResponse.json({ error: "not found" }, { status: 404 });
}

export async function PATCH(req: Request, { params }: Ctx) {
  const { id } = await params;
  const body = (await req.json()) as Patch;
  if (!updateIncident(id, body)) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json(view(id));
}
