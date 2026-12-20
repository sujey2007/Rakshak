/**
 * Client for the Golden Hour Copilot server (apps/web).
 * Set EXPO_PUBLIC_API_URL to the server address reachable from the phone, e.g. http://192.168.1.20:3000.
 * Defaults: web -> http://localhost:3000, Android emulator -> http://10.0.2.2:3000.
 */
import { Platform } from "react-native";

export const API =
  process.env.EXPO_PUBLIC_API_URL ??
  (Platform.OS === "android" ? "http://10.0.2.2:3000" : "http://localhost:3000");

export type Severity = "critical" | "serious" | "minor";
export type RoadUser = "two-wheeler" | "pedestrian" | "car" | "auto" | "truck" | "bus";

export type HospitalRank = {
  id: string; name: string; level: string; lat: number; lon: number; km: number; eta_min: number;
  missing: string[]; capabilities: Record<string, boolean>; needs_transfer: boolean; recommended: boolean; reason: string;
};

export type Incident = {
  id: string; lat: number; lon: number; source: "sos" | "auto"; severity: Severity; road_user: RoadUser; mechanism: string;
  injuries: string; signs: string; treatment: { t: number; text: string }[]; sms?: string; ambulance: string | null; hospital: string | null; status: string;
  timeline: Partial<Record<"detected" | "aid_started" | "ambulance_assigned" | "transport" | "arrived", number>>;
  hospital_name?: string | null; elapsed_min?: number;
  mist?: { M: string; I: string; S: string; T: string; reported: string; severity: string };
};

export type Answer =
  | { status: "ok"; mode: "card" | "llm" | "extractive"; title?: string; note?: string;
      steps: { text: string; cite: number }[]; sources: { n: number; doc: string; page: number; excerpt: string }[] }
  | { status: "refused" | "no_index"; message: string; legal?: boolean; steps: []; sources: [] };

async function call<T>(path: string, init?: RequestInit, timeoutMs = 8000): Promise<T> {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const r = await fetch(`${API}${path}`, {
      ...init, signal: ctl.signal,
      headers: { "content-type": "application/json", ...(init?.headers ?? {}) },
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return (await r.json()) as T;
  } finally {
    clearTimeout(t);
  }
}

export const api = {
  createIncident: (b: { lat: number; lon: number; source: "sos" | "auto"; severity: Severity; road_user: RoadUser; mechanism: string }) =>
    call<Incident & { recommended_hospital: HospitalRank; sms: string }>("/api/incidents", { method: "POST", body: JSON.stringify(b) }),
  incident: (id: string) => call<Incident>(`/api/incidents/${id}`),
  patch: (id: string, body: object) => call<Incident>(`/api/incidents/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  hospitals: (lat: number, lon: number, severity: Severity) =>
    call<HospitalRank[]>(`/api/hospitals?lat=${lat}&lon=${lon}&severity=${severity}`),
  ask: (question: string, incident_id?: string) =>
    call<Answer>("/api/ask", { method: "POST", body: JSON.stringify({ question, incident_id }) }, 20000),
};
