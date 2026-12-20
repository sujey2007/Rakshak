"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { Incident, Ambulance } from "@/lib/incidents";
import type { Mist } from "@/lib/handover";
import { haversineKm, type Hospital } from "@/lib/routing";
import GoldenHourBoard, { BoardLegend } from "@/components/GoldenHourBoard";
import { Footer, Icon, Logo, ThemeToggle, useTheme } from "@/components/ui";
import styles from "./dashboard.module.css";

const LiveMap = dynamic(() => import("@/components/LiveMap"), { ssr: false });

type Row = Incident & { hospital_name: string | null; elapsed_min: number; mist: Mist };
type Data = { now: number; incidents: Row[]; fleet: Ambulance[]; hospitals: Hospital[] };

const STAGE_LABEL: Record<string, string> = {
  detected: "Crash detected", aid_started: "Bystander first aid", ambulance_assigned: "Ambulance assigned",
  transport: "Patient in transport", arrived: "Arrived at trauma care",
};
const clock = (t: number) => new Date(t).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
const mins = (m: number) => `${Math.floor(m)}:${String(Math.floor((m % 1) * 60)).padStart(2, "0")}`;

function stageOf(i: Incident) {
  const t = i.timeline;
  if (t.arrived) return { label: "In care", cls: "ok" };
  if (t.transport) return { label: "Transport", cls: "info" };
  if (t.ambulance_assigned) return { label: "Ambulance en route", cls: "info" };
  if (t.aid_started) return { label: "Bystander aid", cls: "warn" };
  return { label: "Detected", cls: "neutral" };
}

export default function Dashboard() {
  const { theme } = useTheme();
  const [data, setData] = useState<Data | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [now, setNow] = useState(0); // set after mount: avoids a server/client clock mismatch
  const [themeLive, setThemeLive] = useState<"light" | "dark">("light");

  const load = useCallback(async () => {
    const r = await fetch("/api/incidents", { cache: "no-store" });
    const d: Data = await r.json();
    setData(d);
    setSelected((s) => s ?? d.incidents.find((i) => i.status === "active")?.id ?? d.incidents[0]?.id ?? null);
  }, []);

  useEffect(() => {
    load();
    setNow(Date.now());
    const a = setInterval(load, 3000);
    const b = setInterval(() => setNow(Date.now()), 1000);
    const obs = new MutationObserver(() => setThemeLive((document.documentElement.dataset.theme as "light" | "dark") ?? "light"));
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    setThemeLive((document.documentElement.dataset.theme as "light" | "dark") ?? theme);
    return () => { clearInterval(a); clearInterval(b); obs.disconnect(); };
  }, [load, theme]);

  const withEta = useMemo(() => (data?.incidents ?? []).map((i) => {
    const h = data?.hospitals.find((x) => x.id === i.hospital);
    let eta: number | null = null;
    if (h && i.status !== "in_care") {
      const drive = (haversineKm(i.lat, i.lon, h.lat, h.lon) * 1.35) / 48 * 60;
      const start = i.timeline.transport ?? Math.max(now, (i.timeline.ambulance_assigned ?? now) + 8 * 60000);
      eta = (start - i.timeline.detected!) / 60000 + drive;
    }
    return { ...i, eta_care_min: eta };
  }), [data, now]);

  const sel = withEta.find((i) => i.id === selected) ?? null;
  const active = withEta.filter((i) => i.status === "active");
  const freeAmb = data?.fleet.filter((a) => a.status === "free").length ?? 0;
  const icu = data?.hospitals.reduce((s, h) => s + h.icu_beds_free, 0) ?? 0;
  const atRisk = active.filter((i) => (i.eta_care_min ?? 0) > 60).length;

  async function advance(stage: "transport" | "arrived") {
    if (!sel) return;
    await fetch(`/api/incidents/${sel.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ stages: [stage] }) });
    load();
  }

  return (
    <div className={styles.shell}>
      <div className={styles.topWrap}>
      <header className={styles.top}>
        <div className={styles.brand}><Logo /><div><b>Golden Hour Copilot</b><span>Control room · Chengalpattu district</span></div></div>
        <nav className={styles.nav}>
          <a className={styles.on}>Live incidents</a>
          <a href="/coach" target="_blank">CPR coach</a>
          <Link href="/">About</Link>
        </nav>
        <div className={styles.topRight}>
          <span className="badge neutral" title="Two background cases are generated so the board is never empty in a demo">Includes 2 demo cases</span>
          <span className={`mono ${styles.clock}`}>{now ? clock(now) : "--:--:--"}</span>
          <ThemeToggle />
        </div>
      </header>
      <div className="lane" />
      </div>

      <main className={styles.main}>
        <section className={styles.kpis}>
          <Kpi label="Active incidents" value={active.length} note={`${active.filter((i) => i.severity === "critical").length} critical`} tone={active.some((i) => i.severity === "critical") ? "crit" : undefined} />
          <Kpi label="At risk of missing the golden hour" value={atRisk} note="projected arrival after 60 min" alarm={atRisk > 0} />
          <Kpi label="Ambulances free" value={`${freeAmb} / ${data?.fleet.length ?? 0}`} note="district fleet" />
          <Kpi label="Trauma ICU beds free" value={icu} note={`${data?.hospitals.filter((h) => h.ct && h.trauma_surgeon).length ?? 0} trauma-capable hospitals`} />
        </section>

        <section className={styles.grid}>
          <div className={`card ${styles.mapCard}`}>
            <div className="card-h"><Icon name="map" /><h2>Live map</h2><span className="sub">Incidents, routes and hospitals</span></div>
            <div className={styles.map}>
              {data && <LiveMap incidents={withEta} hospitals={data.hospitals} selected={selected} onSelect={setSelected} theme={themeLive} />}
            </div>
          </div>

          <div className={`card ${styles.detail}`}>
            {sel ? <Detail inc={sel} now={now} onAdvance={advance} /> : <div className={styles.empty}>No incident selected</div>}
          </div>

          <div className={`card ${styles.board}`}>
            <div className="card-h"><Icon name="clock" /><h2>Golden hour board</h2><span className="sub">Every case on one 60-minute clock</span>
              <div className="right"><BoardLegend /></div></div>
            <div style={{ padding: "10px 12px 4px" }}>
              <GoldenHourBoard incidents={withEta} now={now} selected={selected} onSelect={setSelected} />
            </div>
          </div>

          <div className={`card ${styles.table}`}>
            <div className="card-h"><Icon name="alert" /><h2>Incidents</h2><span className="sub">{withEta.length} today</span></div>
            <table className="t">
              <thead><tr><th>ID</th><th>Road user</th><th>Severity</th><th>Stage</th><th>Elapsed</th><th>Hospital</th></tr></thead>
              <tbody>
                {withEta.map((i) => {
                  const s = stageOf(i);
                  return (
                    <tr key={i.id} className={i.id === selected ? "sel" : ""} onClick={() => setSelected(i.id)}>
                      <td className="mono">{i.id}</td>
                      <td style={{ textTransform: "capitalize" }}>{i.road_user}</td>
                      <td><span className={`badge ${i.severity === "critical" ? "crit" : i.severity === "serious" ? "warn" : "neutral"}`}>{i.severity}</span></td>
                      <td><span className={`badge ${s.cls}`}><span className="dot" />{s.label}</span></td>
                      <td className="mono">{mins((now - i.timeline.detected!) / 60000)}</td>
                      <td>{i.hospital_name ?? "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className={`card ${styles.side}`}>
            <div className="card-h"><Icon name="hospital" /><h2>Trauma capacity</h2></div>
            <table className="t">
              <thead><tr><th>Hospital</th><th>ICU</th><th>OT</th><th>CT</th></tr></thead>
              <tbody>
                {data?.hospitals.filter((h) => h.ct).map((h) => (
                  <tr key={h.id}><td>{h.name}</td>
                    <td className="num"><span className={`badge ${h.icu_beds_free ? "ok" : "crit"}`}>{h.icu_beds_free}</span></td>
                    <td className="num">{h.ot_free}</td><td><Icon name="check" color="var(--ok)" /></td></tr>
                ))}
              </tbody>
            </table>
            <div className="card-h" style={{ borderTop: "1px solid var(--border)" }}><Icon name="ambulance" /><h2>Fleet</h2></div>
            <table className="t">
              <tbody>
                {data?.fleet.map((a) => (
                  <tr key={a.id}><td className="mono">{a.id}</td><td className="muted">{a.base}</td>
                    <td style={{ textAlign: "right" }}><span className={`badge ${a.status === "free" ? "ok" : a.status === "returning" ? "neutral" : "info"}`}>{a.status}</span></td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <Footer />
      </main>
    </div>
  );
}

function Kpi({ label, value, note, tone, alarm }: { label: string; value: React.ReactNode; note: string; tone?: "crit" | "ok"; alarm?: boolean }) {
  return (
    <div className={`${styles.kpi} ${alarm ? styles.alarm : ""}`}>
      <div className={styles.kv} style={{ color: tone && !alarm ? `var(--${tone})` : undefined }}>{value}</div>
      <div className={styles.kl}>{label}</div>
      <div className={styles.kn}>{note}</div>
    </div>
  );
}

function Detail({ inc, now, onAdvance }: { inc: Row & { eta_care_min: number | null }; now: number; onAdvance: (s: "transport" | "arrived") => void }) {
  const el = (now - inc.timeline.detected!) / 60000;
    return (
    <>
      <div className="card-h">
        <h2 className="mono" style={{ fontSize: 22 }}>{inc.id}</h2>
        <span className={`badge ${inc.severity === "critical" ? "crit" : "warn"}`}>{inc.severity}</span>
        {inc.demo && <span className="badge neutral">demo</span>}
        <div className="right muted" style={{ fontSize: 12 }}>{inc.source === "auto" ? "Auto-detected" : "SOS"} · {inc.mist.reported}</div>
      </div>
      <div className={styles.dBody}>
        <div className={styles.timerLbl}>Golden hour used</div>
        <div className={`mono ${styles.big}`} style={{ color: el > 60 ? "var(--crit)" : undefined }}>{mins(el)}<small>of 60:00</small></div>
        <div className={styles.ruler} aria-hidden>
          {Array.from({ length: 60 }, (_, m) => <i key={m} className={m < el ? (el > 60 ? styles.over : m >= 45 ? styles.late : styles.used) : ""} />)}
        </div>
        <div className={styles.rulerLbl}><span>0</span><span>15</span><span>30</span><span>45</span><span>60 min</span></div>
        <div className={styles.status}>
          {inc.status === "in_care" ? "Patient is in trauma care." : inc.eta_care_min != null ? `Projected to reach trauma care at ${Math.round(inc.eta_care_min)} min.` : "Waiting for a hospital."}
        </div>
        <div className={styles.sect}>MIST handover</div>
        <dl className={styles.mist}>
          <dt>M</dt><dd>{inc.mist.M}</dd>
          <dt>I</dt><dd>{inc.mist.I}</dd>
          <dt>S</dt><dd>{inc.mist.S}</dd>
          <dt>T</dt><dd>{inc.mist.T}</dd>
        </dl>
        <div className={styles.sect}>Timeline</div>
        <ol className={styles.tl}>
          {Object.entries(STAGE_LABEL).map(([k, label]) => {
            const t = inc.timeline[k as keyof Incident["timeline"]];
            return <li key={k} className={t ? styles.done : ""}><span className="mono">{t ? clock(t).slice(0, 5) : "--:--"}</span>{label}</li>;
          })}
        </ol>
        <div className={styles.meta}>
          <div><span className={styles.timerLbl}>Ambulance</span><b className="mono">{inc.ambulance ?? "—"}</b></div>
          <div><span className={styles.timerLbl}>Destination</span><b>{inc.hospital_name ?? "—"}</b></div>
        </div>
        {inc.status !== "in_care" && (
          <div className={styles.actions}>
            {!inc.timeline.transport && <button className="btn" onClick={() => onAdvance("transport")}><Icon name="ambulance" />Mark patient loaded</button>}
            <button className="btn danger" onClick={() => onAdvance("arrived")}><Icon name="hospital" />Mark arrived</button>
          </div>
        )}
      </div>
    </>
  );
}
