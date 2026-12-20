/**
 * Crash detection from the phone accelerometer.
 *
 * Rule: a total acceleration spike of at least 4 g (the threshold used by WreckWatch, White et al., 2011)
 * opens a 15-second countdown. If nobody cancels, help is requested automatically.
 * Honest limits: a dropped phone can exceed 4 g, so the countdown exists to cancel false alarms;
 * a low-speed crash may stay below 4 g and will not be detected. The "Simulate crash" button on the
 * home screen exists for demos and for devices without a sensor (most laptops / web).
 */
import { Accelerometer } from "expo-sensors";
import { router, usePathname } from "expo-router";
import { useEffect, useSyncExternalStore } from "react";

export const CRASH_G = 4;
let armed = false;
let available: boolean | null = null;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

export const crash = {
  setArmed(v: boolean) { armed = v; emit(); },
  subscribe(f: () => void) { subs.add(f); return () => { subs.delete(f); }; },
  snapshot: () => `${armed}|${available}`,
};

export function useCrashState() {
  const snap = useSyncExternalStore(crash.subscribe, crash.snapshot, crash.snapshot);
  const [a, av] = snap.split("|");
  return { armed: a === "true", available: av === "null" ? null : av === "true" };
}

/** Mounted once in the root layout; listens only while armed. */
export function CrashWatcher() {
  const { armed: on } = useCrashState();
  const path = usePathname();
  useEffect(() => {
    Accelerometer.isAvailableAsync().then((v) => { available = v; emit(); }).catch(() => { available = false; emit(); });
  }, []);
  useEffect(() => {
    if (!on || path === "/detect") return;
    let last = 0;
    Accelerometer.setUpdateInterval(50);
    const sub = Accelerometer.addListener(({ x, y, z }) => {
      const g = Math.sqrt(x * x + y * y + z * z);
      const now = Date.now();
      if (g >= CRASH_G && now - last > 30000) {
        last = now;
        router.push({ pathname: "/detect", params: { g: g.toFixed(1) } });
      }
    });
    return () => sub.remove();
  }, [on, path]);
  return null;
}
