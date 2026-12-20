import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Share, Text, View } from "react-native";
import { Body, Button, Card, Label, Screen, mono } from "@/components/ui";
import { api, type Incident } from "@/lib/api";
import { F, useTheme } from "@/lib/theme";

/** MIST handover (Mechanism, Injuries, Signs, Treatment): the format ambulance crews and emergency doctors use. */
export default function Handover() {
  const { c } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [inc, setInc] = useState<Incident | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => { api.incident(id).then(setInc).catch(() => setErr(true)); }, [id]);

  if (!inc?.mist) return <Screen title="Handover note"><Body muted>{err ? "Can't reach the server." : "Loading…"}</Body></Screen>;
  const m = inc.mist;
  const rows: [string, string, string][] = [["M", "Mechanism", m.M], ["I", "Injuries", m.I], ["S", "Signs", m.S], ["T", "Treatment", m.T]];
  const text = `${inc.id} (${m.severity}) reported ${m.reported}\n` + rows.map(([k, , v]) => `${k}: ${v}`).join("\n");

  return (
    <Screen title="Handover note">
      <Body muted>Show this to the ambulance crew. It is filled in from what was reported and done in the app.</Body>
      <Card title={`MIST · ${inc.id}`} right={<Text style={{ color: c.muted, fontSize: 12 }}>{m.reported}</Text>}>
        <View style={{ gap: 12 }}>
          {rows.map(([k, label, v]) => (
            <View key={k} style={{ flexDirection: "row", gap: 12 }}>
              <Text style={{ fontFamily: F.displayHeavy, width: 22, color: c.brand, fontSize: 20 }}>{k}</Text>
              <View style={{ flex: 1 }}>
                <Label style={{ marginBottom: 2 }}>{label}</Label>
                <Text style={{ color: c.text, fontSize: 15 }}>{v}</Text>
              </View>
            </View>
          ))}
        </View>
      </Card>
      {inc.sms ? (
        <Card title="SMS version (160 characters)">
          <Text selectable style={{ color: c.text, fontFamily: mono, fontSize: 13 }}>{inc.sms}</Text>
        </Card>
      ) : null}
      <Button label="Share note" kind="primary" onPress={() => Share.share({ message: text }).catch(() => {})} />
    </Screen>
  );
}
