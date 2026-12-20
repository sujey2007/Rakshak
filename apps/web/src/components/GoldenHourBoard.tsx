"use client";
import type { Incident } from "@/lib/incidents";

/** Every case on one 60-minute clock: detect -> bystander aid -> ambulance/transport -> in care. */
const STAGE_SEGMENTS: [keyof Incident["timeline"], keyof Incident["timeline"] | "now", string, string][] = [
  ["detected", "aid_started", "--stage-detect", "Detected"],
  ["aid_started", "transport", "--stage-aid", "Bystander aid"],
  ["transport", "arrived", "--stage-transport", "Transport"],
  ["arrived", "now", "--stage-care", "In trauma care"],
];

export default function GoldenHourBoard({ incidents, now, selected, onSelect }: {
  incidents: (Incident & { eta_care_min?: number | null })[]; now: number; selected: string | null; onSelect: (id: string) => void;
}) {
  const W = 900, LABEL = 150, MAXM = 75, ROW = 44, top = 26;
  const H = top + Math.max(incidents.length, 1) * ROW + 40;
  const x = (min: number) => LABEL + (Math.min(min, MAXM) / MAXM) * (W - LABEL - 20);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: "block" }} role="img" aria-label="Golden hour board">
      <rect x={x(0)} y={top - 6} width={x(60) - x(0)} height={H - top - 24} fill="var(--sign)" opacity={0.1} />
      <rect x={x(60)} y={top - 6} width={x(MAXM) - x(60)} height={H - top - 24} fill="url(#gh-hatch)" />
      <defs>
        <pattern id="gh-hatch" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="10" height="10" fill="var(--crit)" opacity="0.06" /><rect width="4" height="10" fill="var(--crit)" opacity="0.12" />
        </pattern>
      </defs>
      {Array.from({ length: MAXM / 15 + 1 }, (_, k) => k * 15).map((m) => (
        <g key={m}>
          <line x1={x(m)} x2={x(m)} y1={top - 6} y2={H - 30} stroke="var(--border)" />
          <text x={x(m)} y={H - 12} textAnchor="middle" fontSize="13" fontFamily="var(--font-display)" fontWeight={600} fill="var(--muted)">{m} min</text>
        </g>
      ))}
      <line x1={x(60)} x2={x(60)} y1={top - 6} y2={H - 30} stroke="var(--crit)" strokeWidth={2.5} />
      <text x={x(60) + 6} y={top + 6} fontSize="13" fontFamily="var(--font-display)" fill="var(--crit)" fontWeight={700}>Golden hour ends</text>
      {incidents.map((inc, r) => {
        const y = top + r * ROW;
        const t0 = inc.timeline.detected!;
        const m = (t?: number) => (t ? (t - t0) / 60000 : null);
        const nowMin = (now - t0) / 60000;
        const sel = inc.id === selected;
        return (
          <g key={inc.id} onClick={() => onSelect(inc.id)} style={{ cursor: "pointer" }}>
            {sel && <><rect x={0} y={y - 4} width={W} height={ROW - 4} rx={4} fill="var(--sign-soft)" /><rect x={0} y={y - 4} width={4} height={ROW - 4} fill="var(--sign)" /></>}
            <text x={12} y={y + 14} fontSize="16" fontFamily="var(--font-display)" fontWeight={700} fill="var(--text)">{inc.id}</text>
            <text x={12} y={y + 30} fontSize="12" fill="var(--muted)">{inc.road_user} · {inc.severity}</text>
            {STAGE_SEGMENTS.map(([from, to, color]) => {
              const a = m(inc.timeline[from]);
              if (a === null) return null;
              const bRaw = to === "now" ? nowMin : m(inc.timeline[to]) ?? nowMin;
              if (to !== "now" && from === "aid_started" && !inc.timeline.transport && inc.timeline.arrived) return null;
              const w = Math.max(x(bRaw) - x(a), 3);
              return <rect key={from} x={x(a)} y={y + 3} width={w} height={24} rx={3} fill={`var(${color})`} />;
            })}
            {inc.status !== "in_care" && inc.eta_care_min != null && (
              <>
                <rect x={x(nowMin)} y={y + 3} width={Math.max(x(inc.eta_care_min) - x(nowMin), 0)} height={24} rx={4}
                  fill="none" stroke="var(--stage-transport)" strokeDasharray="4 4" />
                {/* Overdue cases: keep the label clear of the bar, after "now". */}
                <text x={x(Math.max(inc.eta_care_min, nowMin)) + 6} y={y + 19} fontSize="13" fontFamily="var(--font-display)" fontWeight={600}
                  fill={inc.eta_care_min < nowMin ? "var(--crit)" : "var(--muted)"}>
                  {inc.eta_care_min < nowMin ? "Past ETA" : "ETA care"} {Math.round(inc.eta_care_min)} min
                </text>
              </>
            )}
            {inc.status === "in_care" && inc.timeline.arrived && (
              <text x={x(nowMin) + 8} y={y + 20} fontSize="13" fontFamily="var(--font-display)" fill="var(--ok)" fontWeight={700}>
                In care at {Math.round(m(inc.timeline.arrived)!)} min
              </text>
            )}
            <line x1={x(nowMin)} x2={x(nowMin)} y1={y - 2} y2={y + 32} stroke="var(--text)" strokeWidth={2.5} />
            <circle cx={x(nowMin)} cy={y - 2} r={3.5} fill="var(--text)" />
          </g>
        );
      })}
    </svg>
  );
}

export function BoardLegend() {
  return (
    <div style={{ display: "flex", gap: 14, fontSize: 13, color: "var(--text-2)", flexWrap: "wrap" }}>
      {STAGE_SEGMENTS.map(([, , c, label]) => (
        <span key={label} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <i style={{ width: 10, height: 10, borderRadius: 2, background: `var(${c})`, display: "inline-block" }} />{label}
        </span>
      ))}
      <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
        <i style={{ width: 12, height: 10, border: "1.5px dashed var(--stage-transport)", borderRadius: 2, display: "inline-block" }} />Projected
      </span>
    </div>
  );
}
