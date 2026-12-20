/** MIST trauma handover note, and a single-SMS fallback alert for weak networks. */
import type { Incident } from "./incidents";

const ROAD: Record<string, string> = { "two-wheeler": "2W", pedestrian: "PED", car: "CAR", truck: "TRK", bus: "BUS", auto: "AUTO" };
const clock = (t: number) =>
  new Date(t).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Kolkata" });

export type Mist = { M: string; I: string; S: string; T: string; reported: string; severity: string };

export function mist(inc: Incident): Mist {
  let T = inc.treatment.map((t) => `${t.text} (${clock(t.t)})`).join("; ") || "None recorded";
  if (inc.cpr) T += `; CPR ${inc.cpr.compressions} compressions, avg ${inc.cpr.rate}/min`;
  return {
    M: inc.mechanism || `${inc.road_user} crash`,
    I: inc.injuries || "Not yet assessed",
    S: inc.signs || "Not yet assessed",
    T,
    reported: clock(inc.timeline.detected!),
    severity: inc.severity,
  };
}

/** Pack the essentials into one 160-character SMS so it still sends on a single bar of 2G. */
export function sms(inc: Incident, hospitalName?: string | null): string {
  const sev = { critical: "CRIT", serious: "SER", minor: "MIN" }[inc.severity];
  const parts = [`GH#${inc.id.slice(-4)} ${sev}`, `${inc.lat.toFixed(4)},${inc.lon.toFixed(4)}`, ROAD[inc.road_user] ?? "RTA"];
  if (inc.injuries) parts.push(inc.injuries.toUpperCase().replace(/, /g, "/").slice(0, 40));
  if (hospitalName) parts.push(`->${hospitalName.slice(0, 28)}`);
  return parts.join(" ").slice(0, 160);
}
