"use client";
import { useEffect, useRef, useState } from "react";
import { CompressionCounter, feedback, L, posture, type Feedback, type P, type Posture } from "@/lib/cpr";
import { Footer, Icon, Logo, ThemeToggle } from "@/components/ui";
import styles from "./coach.module.css";

const WASM = "/mediapipe"; // copied from node_modules at install (scripts/copy-wasm.mjs)
const MODEL = "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";
const BPM = 110;
const BONES: [number, number][] = [[L.lShoulder, L.rShoulder], [L.lShoulder, L.lElbow], [L.lElbow, L.lWrist], [L.rShoulder, L.rElbow], [L.rElbow, L.rWrist]];

export default function Coach() {
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const counter = useRef(new CompressionCounter());
  const [state, setState] = useState<"idle" | "loading" | "running" | "error">("idle");
  const [err, setErr] = useState("");
  const [rate, setRate] = useState(0);
  const [count, setCount] = useState(0);
  const [post, setPost] = useState<Posture | null>(null);
  const [fb, setFb] = useState<Feedback>({ level: "idle", text: "Press Start, then point the camera at the rescuer from the side." });
  const [beat, setBeat] = useState(true);
  const [voice, setVoice] = useState(true);
  const [secs, setSecs] = useState(0);
  const incident = typeof window !== "undefined" ? new URLSearchParams(location.search).get("incident") : null;
  const lastSpoken = useRef({ text: "", t: 0 });
  const startT = useRef(0);

  // metronome
  useEffect(() => {
    if (state !== "running" || !beat) return;
    const ctx = new AudioContext();
    const id = setInterval(() => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = 880; g.gain.setValueAtTime(0.25, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.06);
      o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.07);
    }, 60000 / BPM);
    return () => { clearInterval(id); ctx.close(); };
  }, [state, beat]);

  // spoken corrections, at most every 4 s and only when the advice changes
  useEffect(() => {
    if (!voice || state !== "running" || fb.level === "idle") return;
    const now = Date.now();
    if (fb.text === lastSpoken.current.text && now - lastSpoken.current.t < 10000) return;
    if (now - lastSpoken.current.t < 4000) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(fb.text); u.lang = "en-IN"; u.rate = 1.05;
    speechSynthesis.speak(u);
    lastSpoken.current = { text: fb.text, t: now };
  }, [fb, voice, state]);

  async function start() {
    setState("loading");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: 960, height: 720 }, audio: false });
      video.current!.srcObject = stream;
      await video.current!.play();
      const { FilesetResolver, PoseLandmarker } = await import("@mediapipe/tasks-vision");
      const files = await FilesetResolver.forVisionTasks(WASM);
      const pose = await PoseLandmarker.createFromOptions(files, {
        baseOptions: { modelAssetPath: MODEL, delegate: "GPU" }, runningMode: "VIDEO", numPoses: 1,
      });
      counter.current = new CompressionCounter();
      startT.current = performance.now();
      setState("running");
      const loop = () => {
        const v = video.current, c = canvas.current;
        if (!v || !c || v.readyState < 2) { requestAnimationFrame(loop); return; }
        const t = performance.now();
        const res = pose.detectForVideo(v, t);
        const lm = res.landmarks?.[0] as P[] | undefined;
        c.width = v.videoWidth; c.height = v.videoHeight;
        const g = c.getContext("2d")!;
        g.clearRect(0, 0, c.width, c.height);
        let p: Posture | null = null;
        if (lm) {
          p = posture(lm);
          const y = (lm[L.lWrist].y + lm[L.rWrist].y) / 2;
          if (p.visible) counter.current.push(t, y);
          g.lineWidth = 5; g.strokeStyle = p.armsStraight ? "#22c55e" : "#f59e0b";
          for (const [a, b] of BONES) { g.beginPath(); g.moveTo(lm[a].x * c.width, lm[a].y * c.height); g.lineTo(lm[b].x * c.width, lm[b].y * c.height); g.stroke(); }
          g.fillStyle = "#fff";
          for (const i of [L.lShoulder, L.rShoulder, L.lElbow, L.rElbow, L.lWrist, L.rWrist]) { g.beginPath(); g.arc(lm[i].x * c.width, lm[i].y * c.height, 6, 0, 7); g.fill(); }
        }
        const r = counter.current.rate(t);
        setRate(r); setCount(counter.current.count); setPost(p); setSecs(Math.floor((t - startT.current) / 1000));
        setFb(feedback(r, p, counter.current.pause(t), counter.current.count));
        requestAnimationFrame(loop);
      };
      loop();
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e)); setState("error");
    }
  }

  async function finish() {
    const stream = video.current?.srcObject as MediaStream | null;
    stream?.getTracks().forEach((t) => t.stop());
    if (incident) {
      await fetch(`/api/incidents/${incident}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cpr: { compressions: count, rate, seconds: secs }, treatment: "CPR with camera coaching" }),
      });
    }
    setState("idle");
    setFb({ level: "idle", text: incident ? `Saved to ${incident}: ${count} compressions.` : `Session ended: ${count} compressions.` });
  }

  const inBand = rate >= 100 && rate <= 120;
  return (
    <div className={styles.page}>
      <header className={styles.top}>
        <div className={styles.brand}><Logo /><div><b>CPR Coach</b><span>On-device pose tracking · no video leaves this device</span></div></div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          {incident && <span className="badge info mono">{incident}</span>}
          <ThemeToggle />
        </div>
      </header>
      <div className="lane" />
      <main className={styles.main}>
        <div className={`card ${styles.stage}`}>
          <video ref={video} playsInline muted className={styles.video} />
          <canvas ref={canvas} className={styles.canvas} />
          {state !== "running" && (
            <div className={styles.overlay}>
              <svg width="170" height="110" viewBox="0 0 170 110" aria-hidden>
                <rect x="0" y="96" width="170" height="6" rx="3" fill="#3a3833" />
                <rect x="44" y="80" width="92" height="16" rx="8" fill="#5a7fa6" />
                <rect x="104" y="84" width="40" height="10" rx="5" fill="#2d3550" />
                <circle cx="36" cy="86" r="10" fill="#c58b62" />
                <path d="M86 62 92 94 118 94" fill="none" stroke="#2d3550" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M86 62 66 32" stroke="#0d7a4c" strokeWidth="16" strokeLinecap="round" />
                <path d="M66 32 64 78" stroke="#0d7a4c" strokeWidth="8" strokeLinecap="round" />
                <rect x="56" y="74" width="16" height="7" rx="3.5" fill="#8a5a3c" />
                <circle cx="70" cy="16" r="10" fill="#8a5a3c" />
                <path d="M62 52h-14M62 60h-10" stroke="#ffc21a" strokeWidth="3" strokeLinecap="round" />
              </svg>
              <h2>{state === "error" ? "The camera didn't start" : "Hands on the centre of the chest, arms straight."}</h2>
              <p>{state === "loading" ? "Starting camera and loading pose model…" : state === "error" ? `Camera unavailable: ${err}` : "Place the phone 1–2 m away, side-on to the rescuer."}</p>
              {state !== "loading" && <button className="btn danger" onClick={start}>Start coaching</button>}
            </div>
          )}
        </div>
        <aside className={styles.panel}>
          <div className={`card ${styles.fb} ${styles[fb.level]}`}>
            <Icon name={fb.level === "good" ? "check" : fb.level === "fix" ? "alert" : "activity"} size={18} />
            <span>{fb.text}</span>
          </div>
          <div className={`card ${styles.metric}`}>
            <div className={styles.kl}>Compression rate</div>
            <div className={styles.rate} style={{ color: rate === 0 ? "var(--muted)" : inBand ? "var(--ok)" : "var(--warn)" }}>
              {rate || "—"}<span>per min</span>
            </div>
            <div className={styles.band}>
              <i style={{ left: `${Math.min(Math.max(((rate || 60) - 60) / 100, 0), 1) * 100}%` }} />
            </div>
            <div className={styles.bandLbl}><span>60</span><span>Target 100–120</span><span>160</span></div>
          </div>
          <div className={styles.row}>
            <div className={`card ${styles.small}`}><div className={styles.kl}>Compressions</div><b>{count}</b></div>
            <div className={`card ${styles.small}`}><div className={styles.kl}>Time</div><b className="mono">{Math.floor(secs / 60)}:{String(secs % 60).padStart(2, "0")}</b></div>
          </div>
          <div className={`card ${styles.checks}`}>
            <Check ok={!!post?.armsStraight} label={`Arms straight${post ? ` (${Math.round(post.elbowAngle)}°)` : ""}`} />
            <Check ok={!!post?.handsTogether} label="Hands together, centre of chest" />
          </div>
          <div className={styles.row}>
            <label className={styles.toggle}><input type="checkbox" checked={beat} onChange={(e) => setBeat(e.target.checked)} /> Metronome {BPM}/min</label>
            <label className={styles.toggle}><input type="checkbox" checked={voice} onChange={(e) => setVoice(e.target.checked)} /> Voice prompts</label>
          </div>
          {state === "running" && <button className="btn primary" onClick={finish}>Finish and save to handover</button>}
          <p className={styles.note}>Measures rate, rhythm and arm position. Compression depth can&apos;t be measured reliably from a single camera, so push at least 5 cm.</p>
        </aside>
      </main>
      <Footer />
    </div>
  );
}

function Check({ ok, label }: { ok: boolean; label: string }) {
  return (
    <div style={{ display: "flex", gap: 8, alignItems: "center", color: ok ? "var(--ok)" : "var(--muted)" }}>
      <Icon name={ok ? "check" : "x"} /> <span style={{ color: "var(--text)" }}>{label}</span>
    </div>
  );
}
