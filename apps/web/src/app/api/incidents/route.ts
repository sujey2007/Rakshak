import { NextResponse } from "next/server";
import { assignAmbulance, createIncident, seedDemo, store, updateIncident } from "@/lib/incidents";
import { mist, sms } from "@/lib/handover";
import { HOSPITALS, rank } from "@/lib/routing";

export const dynamic = "force-dynamic";

export function GET() {
  seedDemo();
  const incidents = [...store.incidents.values()]
    .sort((a, b) => b.timeline.detected! - a.timeline.detected!)
    .map((i) => ({
      ...i,
      hospital_name: HOSPITALS.find((h) => h.id === i.hospital)?.name ?? null,
      elapsed_min: +((Date.now() - i.timeline.detected!) / 60000).toFixed(1),
      mist: mist(i),
    }));
  return NextResponse.json({ now: Date.now(), incidents, fleet: store.fleet, hospitals: HOSPITALS });
}

export async function POST(req: Request) {
  const b = await req.json();
  if (!Number.isFinite(b.lat) || !Number.isFinite(b.lon))
    return NextResponse.json({ error: "lat and lon are required" }, { status: 400 });
  seedDemo();
  const inc = createIncident({ lat: b.lat, lon: b.lon, source: b.source, severity: b.severity, road_user: b.road_user, mechanism: b.mechanism });
  const ambulance = assignAmbulance(inc.id);
  const best = rank(inc.lat, inc.lon, inc.severity)[0];
  updateIncident(inc.id, { hospital: best.id });
  return NextResponse.json({ ...inc, ambulance, recommended_hospital: best, sms: sms(inc, best.name) });
}
