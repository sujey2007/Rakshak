import { router } from "expo-router";
import { Pressable, StyleSheet, Switch, Text, View } from "react-native";
import { Banner, Body, Button, Card, Hazard, Label, Screen } from "@/components/ui";
import { CRASH_G, crash, useCrashState } from "@/lib/crash";
import { F, useTheme } from "@/lib/theme";
import cards from "@/data/cards.json";

/** Cards where a delay can kill within minutes get a red edge; the rest get road-sign yellow. */
const URGENT = new Set(["bleeding", "unconscious", "choking", "spine"]);

export default function Home() {
  const { c } = useTheme();
  const { armed, available } = useCrashState();

  return (
    <Screen back={false}>
      <Pressable accessibilityRole="button" accessibilityLabel="Report a road crash" onPress={() => router.push("/report")}
        style={({ pressed }) => [s.sos, { backgroundColor: c.brand, transform: [{ scale: pressed ? 0.985 : 1 }] }]}>
        <View style={s.sosBody}>
          <Text style={s.sosKicker}>Someone hurt on the road?</Text>
          <Text style={s.sosT}>Report a crash</Text>
          <Text style={s.sosS}>Three quick questions. We send your location, assign an ambulance and pick a hospital that can treat the injury.</Text>
        </View>
        <Hazard height={14} />
      </Pressable>

      <Card title="Automatic crash detection" right={<Switch value={armed} onValueChange={crash.setArmed} disabled={available === false}
        trackColor={{ true: c.ok, false: c.borderStrong }} thumbColor="#fff" />}>
        <Body>
          {available === false
            ? "This device has no motion sensor. Use “Simulate a crash” to try the flow."
            : armed
              ? `Watching for a sudden impact of ${CRASH_G} g or more. You get 15 seconds to cancel before help is called.`
              : `When on, a sudden impact of ${CRASH_G} g or more starts a 15-second countdown, then calls for help if you don't respond.`}
        </Body>
        <Button label="Simulate a crash →" kind="ghost" onPress={() => router.push({ pathname: "/detect", params: { g: "6.2", sim: "1" } })}
          style={{ marginTop: 6, alignSelf: "flex-start", minHeight: 36, paddingHorizontal: 0, borderWidth: 0 }} />
      </Card>

      <View>
        <View style={s.row}>
          <Label style={{ marginBottom: 0 }}>First aid</Label>
          <Text style={{ color: c.muted, fontSize: 13, fontFamily: F.bodyMed }}>works without network</Text>
        </View>
        <View style={s.grid}>
          {cards.map((k) => (
            <Pressable key={k.id} onPress={() => router.push({ pathname: "/guide", params: { card: k.id } })}
              style={({ pressed }) => [s.tile, { backgroundColor: pressed ? c.surface2 : c.surface, borderColor: c.border, borderTopColor: URGENT.has(k.id) ? c.brand : c.sign }]}>
              <Text style={{ color: c.text, fontFamily: F.display, fontSize: 19, lineHeight: 21 }} numberOfLines={2}>{k.title}</Text>
              <Text style={{ color: c.muted, fontSize: 13, marginTop: 6, fontFamily: F.body }}>{k.steps.length} step{k.steps.length > 1 ? "s" : ""} from WHO</Text>
            </Pressable>
          ))}
        </View>
        <Button label="Ask a first-aid question" onPress={() => router.push("/guide")} style={{ marginTop: 10 }} />
      </View>

      <View style={{ flexDirection: "row", gap: 10 }}>
        <Button label="CPR coach" sub="The camera checks your rhythm" onPress={() => router.push("/cpr")} style={{ flex: 1 }} />
        <Button label="Your legal rights" sub="Good Samaritan law" onPress={() => router.push("/samaritan")} style={{ flex: 1 }} />
      </View>

      <Banner tone="info" text="Every first-aid step here is quoted word for word from the WHO-ICRC Basic Emergency Care manual, with its page number. If the manual doesn't cover your question, the app says so instead of guessing." />
    </Screen>
  );
}

const s = StyleSheet.create({
  sos: { borderRadius: 8, overflow: "hidden" },
  sosBody: { paddingVertical: 22, paddingHorizontal: 20 },
  sosKicker: { color: "#fff", opacity: 0.9, fontSize: 16, fontFamily: F.bodyMed },
  sosT: { color: "#fff", fontSize: 46, lineHeight: 48, fontFamily: F.displayHeavy, marginTop: 2 },
  sosS: { color: "#fff", opacity: 0.92, fontSize: 15, lineHeight: 21, marginTop: 8, fontFamily: F.body, maxWidth: 420 },
  row: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", marginBottom: 8 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tile: { width: "48.5%", flexGrow: 1, minHeight: 84, borderWidth: 1, borderTopWidth: 5, borderRadius: 6, padding: 12, justifyContent: "space-between" },
});
