/**
 * In-memory incident store shared by the bystander app and the control-room dashboard.
 * Each incident keeps stage timestamps so the dashboard can place it on the 60-minute board:
 * detected -> aid_started -> ambulance_assigned -> transport -> arrived.
 * (Kept on globalThis so Next.js dev reloads and separate route bundles share one store.
 *  Production would use a database such as Postgres or Firestore.)
 */
import type { Severity } from "./routing";

export const STAGES = ["detected", "aid_started", "ambulance_assigned", "transport", "arrived"] as const;
export type Stage = (typeof STAGES)[number];
export type RoadUser = "two-wheeler" | "pedestrian" | "car" | "truck" | "bus" | "auto";

export type Incident = {
  id: string; lat: number; lon: number; source: "sos" | "auto"; severity: Severity; road_user: RoadUser;
  mechanism: string; injuries: string; signs: string; treatment: { t: number; text: string }[];
  timeline: Partial<Record<Stage, number>>; ambulance: string | null; hospital: string | null;
  cpr: { compressions: number; rate: number; seconds: number } | null; demo: boolean; status: "active" | "in_care";
};
export type Ambulance = { id: string; base: string; status: string };

type Store = { seq: number; incidents: Map<string, Incident>; fleet: Ambulance[] };
const g = globalThis as unknown as { __gh?: Store };
export const store: Store = (g.__gh ??= {
  seq: 418,
  incidents: new Map(),
  fleet: [
    { id: "A23", base: "Chengalpattu", status: "free" },
    { id: "A11", base: "Maduranthakam", status: "free" },
    { id: "A07", base: "Melmaruvathur", status: "free" },
    { id: "A15", base: "Chengalpattu town", status: "free" },
    { id: "A02", base: "Tambaram", status: "free" },
  ],
});

export function createIncident(p: {
  lat: number; lon: number; source?: "sos" | "auto"; severity?: Severity; road_user?: RoadUser;
  mechanism?: string; demo?: boolean; started?: number;
}): Incident {
  const id = `GH-TN-${String(store.seq++).padStart(4, "0")}`;
  const inc: Incident = {
    id, lat: p.lat, lon: p.lon, source: p.source ?? "sos", severity: p.severity ?? "critical",
    road_user: p.road_user ?? "two-wheeler", mechanism: p.mechanism ?? "", injuries: "", signs: "", treatment: [],
    timeline: { detected: p.started ?? Date.now() }, ambulance: null, hospital: null, cpr: null,
    demo: p.demo ?? false, status: "active",
  };
  store.incidents.set(id, inc);
  return inc;
}

export type Patch = Partial<Pick<Incident, "injuries" | "signs" | "mechanism" | "severity" | "hospital" | "cpr" | "road_user">> & {
  stages?: Stage[]; treatment?: string;
};

// Only these fields may be changed by a PATCH; anything else in the body (id, timeline, status…) is ignored.
const PATCHABLE = ["injuries", "signs", "mechanism", "severity", "hospital", "cpr", "road_user"] as const;

export function updateIncident(id: string, p: Patch): Incident | null {
  const inc = store.incidents.get(id);
  if (!inc) return null;
  const { stages, treatment } = p;
  for (const s of Array.isArray(stages) ? stages : []) if (STAGES.includes(s) && !inc.timeline[s]) inc.timeline[s] = Date.now();
  if (typeof treatment === "string" && treatment.trim()) inc.treatment.push({ t: Date.now(), text: treatment.trim() });
  for (const k of PATCHABLE) if (p[k] !== undefined) Object.assign(inc, { [k]: p[k] });
  if (inc.timeline.arrived) {
    inc.status = "in_care";
    const amb = store.fleet.find((a) => a.id === inc.ambulance);
    if (amb) amb.status = "returning";
  }
  return inc;
}

export function assignAmbulance(id: string): string | null {
  const free = store.fleet.find((a) => a.status === "free");
  const inc = store.incidents.get(id);
  if (!free || !inc) return null;
  free.status = `assigned ${id}`;
  inc.ambulance = free.id;
  inc.timeline.ambulance_assigned = Date.now();
  return free.id;
}

/** Two background cases so the dashboard is not empty during a demo. Flagged demo: true. */
export function seedDemo() {
  if ([...store.incidents.values()].some((i) => i.demo)) return;
  const t = Date.now(), m = 60000;
  const a = createIncident({ lat: 12.598, lon: 79.931, severity: "serious", road_user: "pedestrian",
    mechanism: "Pedestrian hit by car at crossing", demo: true, started: t - 17 * m });
  Object.assign(a.timeline, { aid_started: t - 16 * m, ambulance_assigned: t - 14 * m, transport: t - 8 * m });
  Object.assign(a, { ambulance: "A11", injuries: "Closed fracture, left forearm", signs: "Conscious, alert", hospital: "H1" });
  a.treatment.push({ t: t - 15 * m, text: "Arm supported, kept still" });
  store.fleet[1].status = `assigned ${a.id}`;
  const b = createIncident({ lat: 12.455, lon: 79.845, source: "auto", severity: "serious", road_user: "car",
    mechanism: "Car and truck side impact", demo: true, started: t - 28 * m });
  Object.assign(b.timeline, { aid_started: t - 27 * m, ambulance_assigned: t - 25 * m, transport: t - 16 * m, arrived: t - 4 * m });
  Object.assign(b, { ambulance: "A07", injuries: "Chest bruising, 2 occupants", signs: "Both walking and talking", hospital: "H2", status: "in_care" });
  store.fleet[2].status = "returning";
}
