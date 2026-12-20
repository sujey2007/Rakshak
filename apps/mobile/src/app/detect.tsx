import { router, useLocalSearchParams } from "expo-router";
import * as Speech from "expo-speech";
import { useEffect, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button } from "@/components/ui";
import { api } from "@/lib/api";
import { getFix } from "@/lib/location";
import { F, useTheme } from "@/lib/theme";

const SECONDS = 15;

export default function Detect() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { g, sim } = useLocalSearchParams<{ g?: string; sim?: string }>();
  const [left, setLeft] = useState(SECONDS);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fired = useRef(false);

  useEffect(() => {
    Speech.speak("Crash detected. Tap I'm OK to cancel, or help will be called.", { rate: 1 });
    const t = setInterval(() => setLeft((n) => Math.max(0, n - 1)), 1000);
    return () => { clearInterval(t); Speech.stop(); };
  }, []);

  useEffect(() => { if (left === 0) send(); }, [left]); // eslint-disable-line react-hooks/exhaustive-deps

  async function send() {
    if (fired.current) return;
    fired.current = true;
    setSending(true);
    Speech.stop();
    const fix = await getFix();
    try {
      const inc = await api.createIncident({ lat: fix.lat, lon: fix.lon, source: "auto", severity: "critical", road_user: "two-wheeler", mechanism: `auto-detected impact ${g ?? "?"} g` });
      router.replace({ pathname: "/incident/[id]", params: { id: inc.id, demo: fix.demo ? "1" : "0" } });
    } catch {
      setSending(false);
      setError("No data connection. Send an SMS instead:");
      router.replace({ pathname: "/offline", params: { lat: String(fix.lat), lon: String(fix.lon), demo: fix.demo ? "1" : "0", what: "Automatic crash alert, person may be unresponsive" } });
    }
  }

  const pct = left / SECONDS;
  return (
    <View style={[s.wrap, { backgroundColor: c.brand, paddingTop: insets.top + 24, paddingBottom: insets.bottom + 16 }]}>
      <View style={s.inner}>
        <View style={s.pill}><Text style={s.eyebrow}>{sim ? "Simulated impact" : "Impact detected"} · {g ?? "?"} g</Text></View>
        <Text style={s.h1}>Are you okay?</Text>
        <Text style={{ color: "#fff", opacity: 0.92, fontSize: 17, lineHeight: 24, textAlign: "center", marginTop: -4, fontFamily: F.body }}>
          If you don&apos;t respond, we will alert the ambulance control room with your location.
        </Text>

        <View style={s.ring}>
          <View style={[s.fill, { height: `${pct * 100}%` }]} />
          <Text style={s.count}>{sending ? "…" : left}</Text>
          <Text style={{ color: "#fff", fontSize: 18, fontFamily: F.displaySemi, marginTop: -6 }}>{sending ? "Sending" : "seconds left"}</Text>
        </View>

        {error ? <Text style={{ color: "#fff", textAlign: "center", fontFamily: F.bodyBold }}>{error}</Text> : null}

        <View style={{ gap: 10, width: "100%" }}>
          <Button label="I'm OK, cancel" kind="secondary" disabled={sending} onPress={() => { Speech.stop(); router.back(); }} color="#16140f" style={{ minHeight: 60, backgroundColor: "#fff", borderColor: "#fff" }} />
          <Button label="Send help now" kind="primary" loading={sending} onPress={send} color="#fff" style={{ minHeight: 60, backgroundColor: "#16140f", borderColor: "#16140f" }} />
        </View>
      </View>
      <Text style={{ color: "#fff", opacity: 0.8, fontSize: 12, textAlign: "center", fontFamily: F.body, paddingHorizontal: 16 }}>Developed by Team Code Titans · Not a substitute for emergency services. In India, call 108.</Text>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1 },
  inner: { flex: 1, width: "100%", maxWidth: 420, alignSelf: "center", alignItems: "center", paddingHorizontal: 20, gap: 18 },
  pill: { backgroundColor: "#ffc21a", borderRadius: 4, paddingHorizontal: 10, paddingVertical: 2 },
  eyebrow: { fontSize: 17, fontFamily: F.display, color: "#16140f" },
  h1: { fontSize: 52, fontFamily: F.displayHeavy, color: "#fff", lineHeight: 56 },
  ring: { width: 220, height: 220, borderRadius: 110, borderWidth: 5, borderColor: "#fff", overflow: "hidden", alignItems: "center", justifyContent: "center", marginVertical: 8 },
  fill: { position: "absolute", bottom: 0, left: 0, right: 0, backgroundColor: "rgba(255,255,255,0.18)" },
  count: { fontSize: 110, lineHeight: 116, fontFamily: F.displayHeavy, color: "#fff", fontVariant: ["tabular-nums"] },
});
