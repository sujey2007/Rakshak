import { router } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Banner, Body, Button, Card, Label, Screen } from "@/components/ui";
import { api, type RoadUser, type Severity } from "@/lib/api";
import { getFix } from "@/lib/location";
import { F, useTheme } from "@/lib/theme";

const USERS: { id: RoadUser; label: string }[] = [
  { id: "two-wheeler", label: "Two-wheeler" }, { id: "pedestrian", label: "Pedestrian" }, { id: "car", label: "Car" },
  { id: "auto", label: "Auto" }, { id: "truck", label: "Truck" }, { id: "bus", label: "Bus" },
];

type YN = boolean | null;
const QUESTIONS: { key: "breathing" | "awake" | "bleeding"; q: string }[] = [
  { key: "awake", q: "Is the person awake and answering you?" },
  { key: "breathing", q: "Are they breathing normally?" },
  { key: "bleeding", q: "Is there heavy bleeding?" },
];

/** Bystander triage in three yes/no questions (simple, not a clinical score). */
function severityOf(a: Record<string, YN>): Severity {
  if (a.breathing === false || a.awake === false || a.bleeding === true) return "critical";
  if (a.awake === true && a.breathing === true && a.bleeding === false) return "serious";
  return "critical"; // unknown answers are treated as the worse case
}

export default function Report() {
  const { c } = useTheme();
  const [who, setWho] = useState<RoadUser>("two-wheeler");
  const [ans, setAns] = useState<Record<string, YN>>({ awake: null, breathing: null, bleeding: null });
  const [busy, setBusy] = useState(false);
  const sev = severityOf(ans);

  async function submit() {
    setBusy(true);
    const fix = await getFix();
    const signs = QUESTIONS.map((q) => `${q.key}:${ans[q.key] === null ? "unknown" : ans[q.key] ? "yes" : "no"}`).join(", ");
    try {
      const inc = await api.createIncident({ lat: fix.lat, lon: fix.lon, source: "sos", severity: sev, road_user: who, mechanism: `${who} crash reported by bystander` });
      await api.patch(inc.id, { signs }).catch(() => {});
      router.replace({ pathname: "/incident/[id]", params: { id: inc.id, demo: fix.demo ? "1" : "0" } });
    } catch {
      router.replace({ pathname: "/offline", params: { lat: String(fix.lat), lon: String(fix.lon), demo: fix.demo ? "1" : "0", what: `${who} crash, ${sev}, ${signs}` } });
    }
  }

  return (
    <Screen title="Report a crash">
      <Banner tone="crit" text="If you can, call 108 now as well. This report goes to the ambulance control room and does not replace the call." />
      <Card title="Who is hurt?">
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {USERS.map((u) => <Chip key={u.id} label={u.label} on={who === u.id} onPress={() => setWho(u.id)} />)}
        </View>
      </Card>
      <Card title="Quick check" right={<Text style={{ fontFamily: F.display, color: sev === "critical" ? c.brand : c.warn, fontSize: 15 }}>{sev[0].toUpperCase() + sev.slice(1)}</Text>}>
        <View style={{ gap: 14 }}>
          {QUESTIONS.map((q) => (
            <View key={q.key}>
              <Body style={{ marginBottom: 6, color: c.text }}>{q.q}</Body>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <Chip label="Yes" on={ans[q.key] === true} onPress={() => setAns({ ...ans, [q.key]: true })} />
                <Chip label="No" on={ans[q.key] === false} onPress={() => setAns({ ...ans, [q.key]: false })} />
                <Chip label="Not sure" on={ans[q.key] === null} onPress={() => setAns({ ...ans, [q.key]: null })} />
              </View>
            </View>
          ))}
          <Body muted>Unanswered questions count as the worse case. Don&apos;t move the person to check.</Body>
        </View>
      </Card>
      <Button label="Send for help" kind="danger" loading={busy} onPress={submit} style={{ minHeight: 56 }} sub="Shares your current location" />
      <Label style={{ marginTop: 4 }}>Privacy</Label>
      <Body muted>Only the crash location, road user type and these answers are sent. Your name and number are not required.</Body>
    </Screen>
  );
}

function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  const { c } = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: on }}
      style={{ paddingHorizontal: 14, height: 38, borderRadius: 8, borderWidth: 1, justifyContent: "center",
        backgroundColor: on ? c.text : c.surface, borderColor: on ? c.text : c.borderStrong }}>
      <Text style={{ fontFamily: F.displaySemi, color: on ? c.bg : c.text, fontSize: 17 }}>{label}</Text>
    </Pressable>
  );
}
