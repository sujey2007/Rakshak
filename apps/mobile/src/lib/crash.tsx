/**
 * Crash detection from the phone accelerometer.
 *
 * Rule: a total acceleration spike of at least 4 g (the threshold used by WreckWatch, White et al., 2011)
 * opens a 15-second countdown. If nobody cancels, help is requested automatically.
 * Honest limits: a dropped phone can exceed 4 g, so the countdown exists to cancel false alarms;
 * a low-speed crash may stay below 4 g and will not be detected. The "Simulate crash" button on the
 * home screen exists for demos and for devices without a sensor (most laptops / web).
 *
 * Sensors: the native app reads expo-sensors' Accelerometer. In a browser that module has no native
 * side, so we listen to the standard `devicemotion` event instead (phones fire it; laptops usually don't).
 */
import { Accelerometer } from "expo-sensors";
import { router, usePathname } from "expo-router";
import { useEffect, useSyncExternalStore } from "react";
import { Platform } from "react-native";

export const CRASH_G = 4;
const GRAVITY = 9.80665;
/** How long to wait for a first web sensor reading before calling the device sensor-less. */
const WEB_PROBE_MS = 1500;

let armed = false;
let available: boolean | null = null;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
const setAvailable = (v: boolean) => { if (available !== v) { available = v; emit(); } };

type Unsubscribe = () => void;
type Reading = { x: number; y: number; z: number }; // in g

/** iOS Safari only delivers motion events after the user grants permission from a tap. */
async function requestWebPermission() {
  const DME = typeof window !== "undefined" ? (window as unknown as { DeviceMotionEvent?: { requestPermission?: () => Promise<string> } }).DeviceMotionEvent : undefined;
  if (DME?.requestPermission) {
    try { if ((await DME.requestPermission()) !== "granted") setAvailable(false); } catch { setAvailable(false); }
  }
}

function listenWeb(onReading: (r: Reading) => void): Unsubscribe {
  if (typeof window === "undefined" || !("DeviceMotionEvent" in window)) { setAvailable(false); return () => {}; }
  let got = false;
  const handler = (e: DeviceMotionEvent) => {
    const a = e.accelerationIncludingGravity;
    if (!a || a.x == null || a.y == null || a.z == null) return;
    if (!got) { got = true; setAvailable(true); }
    onReading({ x: a.x / GRAVITY, y: a.y / GRAVITY, z: a.z / GRAVITY });
  };
  window.addEventListener("devicemotion", handler);
  // No reading at all: this is a laptop or a browser without a motion sensor. Switch off and say so.
  const probe = setTimeout(() => { if (!got) { armed = false; available = false; emit(); } }, WEB_PROBE_MS);
  return () => { clearTimeout(probe); window.removeEventListener("devicemotion", handler); };
}

function listenNative(onReading: (r: Reading) => void): Unsubscribe {
  try {
    Accelerometer.setUpdateInterval(50);
    const sub = Accelerometer.addListener(onReading);
    return () => sub.remove();
  } catch {
    setAvailable(false);
    return () => {};
  }
}

export const crash = {
  setArmed(v: boolean) {
    armed = v;
    if (v && Platform.OS === "web") void requestWebPermission();
    emit();
  },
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
    // On the web we only learn whether a sensor exists once it is switched on (see listenWeb).
    if (Platform.OS === "web") return;
    Accelerometer.isAvailableAsync().then(setAvailable).catch(() => setAvailable(false));
  }, []);
  useEffect(() => {
    if (!on || path === "/detect") return;
    let last = 0;
    const onReading = ({ x, y, z }: Reading) => {
      const g = Math.sqrt(x * x + y * y + z * z);
      const now = Date.now();
      if (g >= CRASH_G && now - last > 30000) {
        last = now;
        router.push({ pathname: "/detect", params: { g: g.toFixed(1) } });
      }
    };
    return Platform.OS === "web" ? listenWeb(onReading) : listenNative(onReading);
  }, [on, path]);
  return null;
}
