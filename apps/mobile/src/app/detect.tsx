import { router, useLocalSearchParams } from "expo-router";
import * as Speech from "expo-speech";
import { useEffect, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, Footer } from "@/components/ui";
import { api } from "@/lib/api";
import { getFix } from "@/lib/location";
import { useTheme } from "@/lib/theme";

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
    <View style={[s.wrap, { backgroundColor: c.bg, paddingTop: insets.top + 24, paddingBottom: insets.bottom + 16 }]}>
      <View style={s.inner}>
        <Text style={[s.eyebrow, { color: c.brand }]}>{sim ? "SIMULATED IMPACT" : "IMPACT DETECTED"} · {g ?? "?"} g</Text>
        <Text style={[s.h1, { color: c.text }]}>Are you okay?</Text>
        <Text style={{ color: c.text2, fontSize: 15, textAlign: "center", marginTop: 8 }}>
          If you don&apos;t respond, we will alert the ambulance control room with your location.
        </Text>

        <View style={[s.ring, { borderColor: c.border }]}>
          <View style={[s.fill, { backgroundColor: c.brandSoft, height: `${pct * 100}%` }]} />
          <Text style={[s.count, { color: c.brand }]}>{sending ? "…" : left}</Text>
          <Text style={{ color: c.muted, fontSize: 13 }}>{sending ? "Sending" : "seconds"}</Text>
        </View>

        {error ? <Text style={{ color: c.warn, textAlign: "center" }}>{error}</Text> : null}

        <View style={{ gap: 10, width: "100%" }}>
          <Button label="I'm OK, cancel" kind="secondary" disabled={sending} onPress={() => { Speech.stop(); router.back(); }} style={{ minHeight: 56 }} />
          <Button label="Send help now" kind="danger" loading={sending} onPress={send} style={{ minHeight: 56 }} />
        </View>
      </View>
      <View style={{ width: "100%", maxWidth: 560, alignSelf: "center", paddingHorizontal: 16 }}><Footer /></View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1 },
  inner: { flex: 1, width: "100%", maxWidth: 420, alignSelf: "center", alignItems: "center", paddingHorizontal: 20, gap: 18 },
  eyebrow: { fontSize: 12, fontWeight: "700", letterSpacing: 1 },
  h1: { fontSize: 32, fontWeight: "800", letterSpacing: -0.5 },
  ring: { width: 200, height: 200, borderRadius: 100, borderWidth: 2, overflow: "hidden", alignItems: "center", justifyContent: "center", marginVertical: 12 },
  fill: { position: "absolute", bottom: 0, left: 0, right: 0 },
  count: { fontSize: 64, fontWeight: "800", fontVariant: ["tabular-nums"] },
});
