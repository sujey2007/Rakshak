import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { CompressionCounter, angle, posture } from "../src/lib/cpr";
import { createIncident, updateIncident } from "../src/lib/incidents";
import { mist, sms } from "../src/lib/handover";
import { haversineKm, listOf, rank } from "../src/lib/routing";

const ROOT = path.resolve(__dirname, "..");

describe("first-aid cards", () => {
  const cards = JSON.parse(fs.readFileSync(path.join(ROOT, "data/cards.json"), "utf8"));
  const index = JSON.parse(fs.readFileSync(path.join(ROOT, "data/index.json"), "utf8"));
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

  it("every step is a verbatim WHO sentence found on its cited PDF page", () => {
    for (const card of cards)
      for (const step of card.steps) {
        const onPage = index.chunks.filter((c: { page: number }) => c.page === step.page);
        expect(onPage.some((c: { text: string }) => norm(c.text).includes(norm(step.text))), `${card.id}: ${step.text}`).toBe(true);
      }
  });

  it("mobile app bundles the same cards as the server", () => {
    const mobile = JSON.parse(fs.readFileSync(path.join(ROOT, "../mobile/src/data/cards.json"), "utf8"));
    expect(mobile).toEqual(cards);
  });
});

describe("hospital routing", () => {
  it("haversine matches a known distance (Chennai Central to Chengalpattu ~ 52 km)", () => {
    expect(haversineKm(13.0827, 80.2707, 12.6919, 79.9771)).toBeGreaterThan(50);
    expect(haversineKm(13.0827, 80.2707, 12.6919, 79.9771)).toBeLessThan(55);
  });

  it("skips a nearer facility that lacks trauma capability for a critical patient", () => {
    const r = rank(12.552, 79.912, "critical");
    const nearest = [...r].sort((a, b) => a.km - b.km)[0];
    const best = r.find((h) => h.recommended)!;
    expect(nearest.missing.length).toBeGreaterThan(0);
    expect(best.missing).toEqual([]);
    expect(best.reason).toContain(nearest.name);
  });

  it("breaks ties by distance", () => {
    const r = rank(12.635, 79.955, "critical");
    expect(r[0].km).toBeLessThanOrEqual(r[1].km);
  });

  it("lists capabilities in readable English", () => {
    expect(listOf(["CT scan", "Trauma surgeon", "ICU bed free"])).toBe("CT scan, trauma surgeon or ICU bed free");
  });
});

describe("CPR compression counter", () => {
  it("counts compressions and measures rate from a 110/min sine wave", () => {
    const c = new CompressionCounter();
    const period = 60000 / 110;
    for (let t = 0; t <= 10000; t += 33) c.push(t, 0.5 + 0.03 * Math.sin((2 * Math.PI * t) / period));
    expect(c.count).toBeGreaterThanOrEqual(16);
    expect(c.count).toBeLessThanOrEqual(19);
    expect(Math.abs(c.rate(10000) - 110)).toBeLessThanOrEqual(8);
  });

  it("ignores small jitter below the amplitude threshold", () => {
    const c = new CompressionCounter();
    for (let t = 0; t <= 5000; t += 33) c.push(t, 0.5 + 0.003 * Math.sin(t / 50));
    expect(c.count).toBe(0);
  });

  it("elbow angle: straight arm is ~180 degrees", () => {
    expect(angle({ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 0, y: 2 })).toBeCloseTo(180, 0);
    expect(angle({ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 })).toBeCloseTo(90, 0);
  });

  it("posture: straight arms and hands together", () => {
    const lm = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 1 }));
    lm[11] = { x: 0.4, y: 0.3, visibility: 1 }; lm[12] = { x: 0.6, y: 0.3, visibility: 1 };
    lm[13] = { x: 0.45, y: 0.45, visibility: 1 }; lm[14] = { x: 0.55, y: 0.45, visibility: 1 };
    lm[15] = { x: 0.49, y: 0.6, visibility: 1 }; lm[16] = { x: 0.51, y: 0.6, visibility: 1 };
    const p = posture(lm);
    expect(p.visible).toBe(true);
    expect(p.handsTogether).toBe(true);
    expect(p.armsStraight).toBe(true);
  });
});

describe("incident and MIST handover", () => {
  it("records stages once and builds a MIST note and a 160-char SMS", () => {
    const inc = createIncident({ lat: 12.55, lon: 79.91, source: "sos", severity: "critical", road_user: "pedestrian", mechanism: "hit by bus" });
    updateIncident(inc.id, { stages: ["aid_started"], treatment: "Direct pressure on leg wound" });
    const first = inc.timeline.aid_started;
    updateIncident(inc.id, { stages: ["aid_started"] });
    expect(inc.timeline.aid_started).toBe(first);
    const m = mist(inc);
    expect(m.M).toContain("hit by bus");
    expect(m.T).toContain("Direct pressure");
    expect(sms(inc, "Govt. Medical College Hospital").length).toBeLessThanOrEqual(160);
  });

  it("ignores fields a PATCH may not change (id, timeline, status) and non-text treatment", () => {
    const inc = createIncident({ lat: 12.55, lon: 79.91, source: "sos", severity: "critical" });
    const { id, timeline: { detected } } = inc;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    updateIncident(id, { id: "X", status: "in_care", timeline: {}, treatment: { t: 1 }, signs: "breathing" } as any);
    expect(inc.id).toBe(id);
    expect(inc.status).not.toBe("in_care");
    expect(inc.timeline.detected).toBe(detected);
    expect(inc.treatment).toHaveLength(0);
    expect(inc.signs).toBe("breathing");
  });
});
