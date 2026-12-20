/**
 * CPR feedback from pose landmarks (MediaPipe Pose, 33 points, normalised image coords).
 * Compressions are counted from the vertical motion of the hands (mean wrist y):
 * a compression is a down-then-up cycle whose amplitude exceeds a noise threshold.
 * Pure functions, so they can be unit-tested without a camera.
 */
export type P = { x: number; y: number; visibility?: number };
export const L = { lShoulder: 11, rShoulder: 12, lElbow: 13, rElbow: 14, lWrist: 15, rWrist: 16 };

export function angle(a: P, b: P, c: P): number {
  const v1 = { x: a.x - b.x, y: a.y - b.y }, v2 = { x: c.x - b.x, y: c.y - b.y };
  const cos = (v1.x * v2.x + v1.y * v2.y) / (Math.hypot(v1.x, v1.y) * Math.hypot(v2.x, v2.y) || 1);
  return (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI;
}

export type Posture = { armsStraight: boolean; handsTogether: boolean; elbowAngle: number; visible: boolean };

export function posture(lm: P[]): Posture {
  const vis = [L.lShoulder, L.rShoulder, L.lElbow, L.rElbow, L.lWrist, L.rWrist].every((i) => (lm[i]?.visibility ?? 1) > 0.5);
  const la = angle(lm[L.lShoulder], lm[L.lElbow], lm[L.lWrist]);
  const ra = angle(lm[L.rShoulder], lm[L.rElbow], lm[L.rWrist]);
  const shoulderW = Math.hypot(lm[L.lShoulder].x - lm[L.rShoulder].x, lm[L.lShoulder].y - lm[L.rShoulder].y) || 0.2;
  const wristGap = Math.hypot(lm[L.lWrist].x - lm[L.rWrist].x, lm[L.lWrist].y - lm[L.rWrist].y);
  const elbowAngle = Math.min(la, ra);
  return { armsStraight: elbowAngle > 150, handsTogether: wristGap < shoulderW * 0.6, elbowAngle, visible: vis };
}

/** Streaming compression counter with hysteresis. Feed (timeMs, wristY) every frame. */
export class CompressionCounter {
  private ema: number | null = null;
  private low = Infinity;
  private high = -Infinity;
  private dir: "down" | "up" = "up";
  times: number[] = [];
  constructor(private minAmp = 0.012) {}

  push(t: number, y: number): boolean {
    this.ema = this.ema === null ? y : this.ema * 0.5 + y * 0.5;
    const v = this.ema;
    let counted = false;
    if (this.dir === "up") {
      // hands rising (y decreasing in image coords); wait for a real push down
      this.high = Math.min(this.high === -Infinity ? v : this.high, v);
      if (v - this.high > this.minAmp) { this.dir = "down"; this.low = v; }
    } else {
      this.low = Math.max(this.low, v);
      if (this.low - v > this.minAmp) {
        this.dir = "up"; this.high = v;
        const last = this.times[this.times.length - 1];
        if (!last || t - last > 300) { this.times.push(t); counted = true; } // ignore >200/min jitter
      }
    }
    return counted;
  }

  get count() { return this.times.length; }

  /** Rate from the median interval of the last 6 compressions, compressions per minute. */
  rate(now: number): number {
    const recent = this.times.filter((t) => now - t < 8000);
    if (recent.length < 3) return 0;
    const gaps = recent.slice(1).map((t, i) => t - recent[i]).sort((a, b) => a - b);
    return Math.round(60000 / gaps[Math.floor(gaps.length / 2)]);
  }

  /** Seconds since the last compression, to catch pauses. */
  pause(now: number) { const l = this.times[this.times.length - 1]; return l ? (now - l) / 1000 : 0; }
}

export type Feedback = { level: "good" | "fix" | "idle"; text: string };

export function feedback(rate: number, p: Posture | null, pause: number, count: number): Feedback {
  if (!p || !p.visible) return { level: "idle", text: "Point the camera at the person giving CPR, side-on, whole upper body in view." };
  if (count > 0 && pause > 3) return { level: "fix", text: "Don't stop. Keep pushing until help arrives." };
  if (!p.handsTogether) return { level: "fix", text: "Put both hands together in the centre of the chest." };
  if (!p.armsStraight) return { level: "fix", text: "Lock your elbows. Keep your arms straight." };
  if (count < 3) return { level: "idle", text: "Start pushing hard and fast in the centre of the chest." };
  if (rate < 100) return { level: "fix", text: "Push faster. Follow the beat." };
  if (rate > 120) return { level: "fix", text: "Slightly slower. Follow the beat." };
  return { level: "good", text: "Good rate. Keep going." };
}
