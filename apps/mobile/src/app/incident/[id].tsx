import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Linking, Text, View } from "react-native";
import { Badge, Banner, Body, Button, Card, Label, Screen, mono } from "@/components/ui";
import { api, type HospitalRank, type Incident } from "@/lib/api";
import { useTheme } from "@/lib/theme";

const STAGES: [keyof Incident["timeline"], string][] = [
  ["detected", "Crash reported"], ["aid_started", "First aid started"], ["ambulance_assigned", "Ambulance assigned"],
  ["transport", "Patient in ambulance"], ["arrived", "Arrived at hospital"],
];

export default function IncidentScreen() {
  const { c } = useTheme();
  const { id, demo } = useLocalSearchParams<{ id: string; demo?: string }>();
  const [inc, setInc] = useState<Incident | null>(null);
  const [ranked, setRanked] = useState<HospitalRank[]>([]);
  const [offline, setOffline] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  const load = useCallback(async () => {
    try {
      const i = await api.incident(id);
      setInc(i);
      setOffline(false);
      return i;
    } catch {
      setOffline(true);
      return null;
    }
  }, [id]);

  useEffect(() => {
    // First fetch runs on a timer tick (not synchronously in the effect), then every 4 s.
    const first = setTimeout(() => {
      load().then((i) => { if (i) api.hospitals(i.lat, i.lon, i.severity).then(setRanked).catch(() => {}); });
    }, 0);
    const a = setInterval(load, 4000);
    const b = setInterval(() => setNow(Date.now()), 1000);
    return () => { clearTimeout(first); clearInterval(a); clearInterval(b); };
  }, [load]);

  if (!inc) return <Screen title="Help requested"><Body muted>{offline ? "Can't reach the server." : "Loading…"}</Body></Screen>;

  const best = ranked.find((h) => h.recommended);
  const elapsed = Math.max(0, (now - (inc.timeline.detected ?? now)) / 1000);
  const mm = String(Math.floor(elapsed / 60)).padStart(2, "0"), ss = String(Math.floor(elapsed % 60)).padStart(2, "0");
  const maps = best ? `https://www.google.com/maps/dir/?api=1&origin=${inc.lat},${inc.lon}&destination=${best.lat},${best.lon}&travelmode=driving` : null;

  return (
    <Screen title={`Help requested · ${inc.id}`}>
      {offline ? <Banner text="Connection lost. Showing the last update." /> : null}
      {demo === "1" ? <Banner tone="info" text="Location permission unavailable, so a sample location (GST road near Madurantakam) is used for this demo." /> : null}

      <Card>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Label style={{ marginBottom: 2 }}>Golden hour used</Label>
            <Text style={{ color: c.text, fontSize: 34, fontWeight: "700", fontFamily: mono }}>{mm}:{ss}</Text>
          </View>
          <View style={{ alignItems: "flex-end", gap: 6 }}>
            <Badge label={inc.severity} tone={inc.severity === "critical" ? "crit" : "warn"} />
            <Badge label={inc.source === "auto" ? "auto-detected" : "bystander SOS"} />
          </View>
        </View>
        <View style={{ height: 6, borderRadius: 3, backgroundColor: c.surface2, marginTop: 10, overflow: "hidden" }}>
          <View style={{ width: `${Math.min(100, (elapsed / 3600) * 100)}%`, height: "100%", backgroundColor: elapsed > 2700 ? c.brand : c.accent }} />
        </View>
      </Card>

      <Card title="Ambulance" right={inc.ambulance ? <Badge label={`${inc.ambulance} assigned`} tone="info" /> : <Badge label="finding nearest" tone="warn" />}>
        <Body>{inc.timeline.transport ? "Patient is in the ambulance." : inc.ambulance ? "On the way. Stay with the person and keep the road safe around you." : "The control room is assigning the nearest free ambulance."}</Body>
      </Card>

      {best ? (
        <Card title="Going to" right={<Badge label={best.level} tone="ok" />}>
          <Text style={{ color: c.text, fontSize: 17, fontWeight: "700" }}>{best.name}</Text>
          <Body muted style={{ marginTop: 2 }}>{best.km.toFixed(1)} km · about {best.eta_min} min by road</Body>
          <Body style={{ marginTop: 8 }}>{best.reason}</Body>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 10 }}>
            {Object.entries(best.capabilities).map(([k, v]) => <Badge key={k} label={`${v ? "✓" : "✕"} ${k}`} tone={v ? "ok" : "neutral"} />)}
          </View>
          {maps ? <Button label="Open route in Google Maps" onPress={() => Linking.openURL(maps)} style={{ marginTop: 12 }} /> : null}
          <Body muted style={{ marginTop: 8 }}>Hospital capabilities shown are sample data for the demo district.</Body>
        </Card>
      ) : null}

      <View style={{ flexDirection: "row", gap: 10 }}>
        <Button label="First aid" kind="primary" onPress={() => router.push({ pathname: "/guide", params: { incident: inc.id } })} style={{ flex: 1 }} />
        <Button label="CPR coach" onPress={() => router.push({ pathname: "/cpr", params: { incident: inc.id } })} style={{ flex: 1 }} />
      </View>
      <View style={{ flexDirection: "row", gap: 10 }}>
        <Button label="Handover note" onPress={() => router.push({ pathname: "/handover", params: { id: inc.id } })} style={{ flex: 1 }} />
        <Button label="Your rights" onPress={() => router.push({ pathname: "/samaritan", params: { id: inc.id } })} style={{ flex: 1 }} />
      </View>

      <Card title="Timeline">
        {STAGES.map(([k, label]) => {
          const t = inc.timeline[k];
          return (
            <View key={k} style={{ flexDirection: "row", gap: 12, paddingVertical: 4 }}>
              <Text style={{ width: 48, color: t ? c.text : c.muted, fontFamily: mono, fontSize: 13 }}>{t ? new Date(t).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false }) : "--:--"}</Text>
              <Text style={{ color: t ? c.text : c.muted, fontSize: 14 }}>{label}</Text>
            </View>
          );
        })}
      </Card>
    </Screen>
  );
}
