import * as Location from "expo-location";

/** Used only when location permission is refused or unavailable (e.g. a desktop demo). Labelled in the UI. */
export const DEMO_POINT = { lat: 12.552, lon: 79.912 }; // NH-32 (GST road) near Madurantakam: nearest facility is a PHC (sample)

export type Fix = { lat: number; lon: number; demo: boolean; accuracy?: number };

export async function getFix(): Promise<Fix> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") return { ...DEMO_POINT, demo: true };
    const p = await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
      new Promise<null>((r) => setTimeout(() => r(null), 8000)),
    ]);
    if (!p) return { ...DEMO_POINT, demo: true };
    return { lat: p.coords.latitude, lon: p.coords.longitude, demo: false, accuracy: p.coords.accuracy ?? undefined };
  } catch {
    return { ...DEMO_POINT, demo: true };
  }
}

/** Plain-text SMS for when there is no data connection: works on any phone network. */
export function smsBody(f: Fix, what: string) {
  return `ROAD CRASH. ${what}. Location ${f.lat.toFixed(5)},${f.lon.toFixed(5)} https://maps.google.com/?q=${f.lat.toFixed(5)},${f.lon.toFixed(5)} - sent by Golden Hour Copilot`;
}
