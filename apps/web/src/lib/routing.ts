/**
 * Trauma-capable hospital selection. Nearest is not best: a hospital without CT, a surgeon or
 * blood forces a second transfer. Score = estimated drive minutes + penalty if anything the
 * injury needs is missing. Drive time is an offline estimate (straight-line distance x road
 * factor / average speed); swap in OSRM or a maps API for real road routing.
 */
import hospitalsJson from "../../data/hospitals.json";

export type Hospital = {
  id: string; name: string; level: string; lat: number; lon: number; phone: string;
  ct: boolean; trauma_surgeon: boolean; ortho: boolean; blood_bank: boolean; icu_beds_free: number; ot_free: number;
};
export type Severity = "critical" | "serious" | "minor";
type Cap = "ct" | "trauma_surgeon" | "ortho" | "blood_bank" | "icu";

export const HOSPITALS = hospitalsJson as Hospital[];
const ROAD_FACTOR = 1.35;
const AVG_KMPH = 48;
const TRANSFER_PENALTY = 40;
const NEEDS: Record<Severity, Cap[]> = {
  critical: ["ct", "trauma_surgeon", "blood_bank", "icu"],
  serious: ["ct", "ortho", "blood_bank"],
  minor: [],
};
export const CAP_LABEL: Record<Cap, string> = {
  ct: "CT scan", trauma_surgeon: "Trauma surgeon", ortho: "Orthopaedic surgeon", blood_bank: "Blood bank", icu: "ICU bed free",
};

export function haversineKm(aLat: number, aLon: number, bLat: number, bLon: number) {
  const r = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(r(bLat - aLat) / 2) ** 2 + Math.cos(r(aLat)) * Math.cos(r(bLat)) * Math.sin(r(bLon - aLon) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

const has = (h: Hospital, c: Cap) => (c === "icu" ? h.icu_beds_free > 0 : h[c]);

export type Ranked = Hospital & {
  km: number; eta_min: number; missing: string[]; capabilities: Record<string, boolean>;
  score: number; needs_transfer: boolean; recommended?: boolean; reason?: string;
};

export function rank(lat: number, lon: number, severity: Severity = "critical", list = HOSPITALS): Ranked[] {
  const needs = NEEDS[severity] ?? NEEDS.critical;
  const out: Ranked[] = list.map((h) => {
    const km = haversineKm(lat, lon, h.lat, h.lon) * ROAD_FACTOR;
    const eta = Math.round((km / AVG_KMPH) * 60);
    const missing = needs.filter((c) => !has(h, c));
    return {
      ...h, km: +km.toFixed(1), eta_min: eta, missing: missing.map((m) => CAP_LABEL[m]),
      capabilities: Object.fromEntries((Object.keys(CAP_LABEL) as Cap[]).map((c) => [CAP_LABEL[c], has(h, c)])),
      score: eta + (missing.length ? TRANSFER_PENALTY : 0) + 3 * missing.length,
      needs_transfer: missing.length > 0,
    };
  });
  out.sort((a, b) => a.score - b.score || a.km - b.km); // ties: shorter distance wins
  if (out.length) {
    const best = out[0];
    const nearest = out.reduce((a, b) => (b.eta_min < a.eta_min ? b : a));
    best.recommended = true;
    best.reason =
      nearest.id !== best.id && nearest.needs_transfer
        ? `${nearest.name} is closer (${nearest.eta_min} min) but lacks ${listOf(nearest.missing)}, so the patient would need a second transfer.`
        : "Closest hospital that can treat this injury.";
  }
  return out;
}

/** "a, b or c", keeping acronyms like CT and ICU in capitals. */
export function listOf(items: string[]): string {
  const low = items.map((x) => x.replace(/\b([A-Z][a-z]+)/g, (w) => w.toLowerCase()));
  return low.length <= 1 ? low.join("") : `${low.slice(0, -1).join(", ")} or ${low[low.length - 1]}`;
}
