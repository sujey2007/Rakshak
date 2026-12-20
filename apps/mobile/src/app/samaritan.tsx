import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { Banner, Body, Card, Screen, mono } from "@/components/ui";
import { api, type Incident } from "@/lib/api";
import { F, useTheme } from "@/lib/theme";

/**
 * Good Samaritan protection. Sources: Motor Vehicles Act 1988, Section 134A (inserted by the MV (Amendment) Act 2019),
 * and the Motor Vehicles (Rights of Good Samaritan) Rules, 2020 (MoRTH notification G.S.R. 594(E), 29 Sept 2020).
 * Written in plain words; not legal advice.
 */
const RIGHTS = [
  "You cannot be held liable, civilly or criminally, for injury or death of the victim caused by your help or your failure to act while helping (Sec. 134A).",
  "You do not have to give your name, phone number or address to the police or the hospital.",
  "The hospital cannot detain you or ask you to pay for the victim's treatment.",
  "You cannot be forced to be a witness. If you choose to be one, you are examined only once.",
  "You must be treated respectfully, without discrimination of any kind.",
];

export default function Samaritan() {
  const { c } = useTheme();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [inc, setInc] = useState<Incident | null>(null);
  useEffect(() => { if (id) api.incident(id).then(setInc).catch(() => {}); }, [id]);
  const fmt = (t?: number) => (t ? new Date(t).toLocaleString("en-IN", { hour12: false }) : "—");

  return (
    <Screen title="Your rights as a helper">
      <Banner tone="info" text="Indian law protects people who help road crash victims. Helping is never a crime." />
      <Card title="Good Samaritan protection">
        <View style={{ gap: 10 }}>
          {RIGHTS.map((r, i) => (
            <View key={i} style={{ flexDirection: "row", gap: 10 }}>
              <Text style={{ fontFamily: F.displayHeavy, color: c.ok }}>✓</Text>
              <Body style={{ flex: 1, color: c.text }}>{r}</Body>
            </View>
          ))}
        </View>
        <Body muted style={{ marginTop: 12 }}>Motor Vehicles Act 1988, Sec. 134A and the Motor Vehicles (Rights of Good Samaritan) Rules, 2020. Plain-language summary, not legal advice.</Body>
      </Card>

      {inc ? (
        <Card title="Your help record">
          <Body muted style={{ marginBottom: 8 }}>Kept on the incident so you can show when you called and what you did. You don&apos;t need to share it.</Body>
          <Text selectable style={{ color: c.text, fontFamily: mono, fontSize: 12, lineHeight: 19 }}>
            {`Incident   ${inc.id}\nReported   ${fmt(inc.timeline.detected)}\nFirst aid  ${fmt(inc.timeline.aid_started)}\nAmbulance  ${inc.ambulance ?? "—"} at ${fmt(inc.timeline.ambulance_assigned)}\nHanded over ${fmt(inc.timeline.transport)}`}
          </Text>
        </Card>
      ) : null}
    </Screen>
  );
}
