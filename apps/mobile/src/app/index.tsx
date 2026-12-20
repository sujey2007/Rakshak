import { router } from "expo-router";
import { Pressable, StyleSheet, Switch, Text, View } from "react-native";
import { Banner, Body, Button, Card, Label, Screen } from "@/components/ui";
import { CRASH_G, crash, useCrashState } from "@/lib/crash";
import { useTheme } from "@/lib/theme";
import cards from "@/data/cards.json";

export default function Home() {
  const { c } = useTheme();
  const { armed, available } = useCrashState();

  return (
    <Screen back={false}>
      <Pressable accessibilityRole="button" accessibilityLabel="Report a road crash" onPress={() => router.push("/report")}
        style={({ pressed }) => [s.sos, { backgroundColor: c.brand, opacity: pressed ? 0.9 : 1 }]}>
        <Text style={s.sosT}>Report a crash</Text>
        <Text style={s.sosS}>Sends your location, assigns an ambulance and picks the right hospital</Text>
      </Pressable>

      <Card title="Automatic crash detection" right={<Switch value={armed} onValueChange={crash.setArmed} disabled={available === false} />}>
        <Body>
          {available === false
            ? "This device has no motion sensor. Use the button below to try the flow."
            : armed
              ? `Watching for a sudden impact of ${CRASH_G} g or more. You get 15 seconds to cancel before help is called.`
              : `When on, a sudden impact of ${CRASH_G} g or more starts a 15-second countdown, then calls for help if you don't respond.`}
        </Body>
        <Button label="Simulate a crash" kind="ghost" onPress={() => router.push({ pathname: "/detect", params: { g: "6.2", sim: "1" } })} style={{ marginTop: 8, alignSelf: "flex-start", minHeight: 36, paddingHorizontal: 0 }} />
      </Card>

      <View>
        <Label>First aid · works offline</Label>
        <View style={s.grid}>
          {cards.map((k) => (
            <Pressable key={k.id} onPress={() => router.push({ pathname: "/guide", params: { card: k.id } })}
              style={({ pressed }) => [s.tile, { backgroundColor: c.surface, borderColor: c.border, opacity: pressed ? 0.8 : 1 }]}>
              <Text style={{ color: c.text, fontWeight: "600", fontSize: 14 }} numberOfLines={2}>{k.title}</Text>
              <Text style={{ color: c.muted, fontSize: 12, marginTop: 4 }}>{k.steps.length} WHO step{k.steps.length > 1 ? "s" : ""}</Text>
            </Pressable>
          ))}
        </View>
        <Button label="Ask a first-aid question" onPress={() => router.push("/guide")} style={{ marginTop: 10 }} />
      </View>

      <View style={{ flexDirection: "row", gap: 10 }}>
        <Button label="CPR coach" sub="Camera checks your rhythm" onPress={() => router.push("/cpr")} style={{ flex: 1 }} />
        <Button label="Your legal rights" sub="Good Samaritan law" onPress={() => router.push("/samaritan")} style={{ flex: 1 }} />
      </View>

      <Banner tone="info" text="Every first-aid step in this app is quoted from the WHO-ICRC Basic Emergency Care manual, with its page number. If the answer isn't in the manual, the app says so instead of guessing." />
    </Screen>
  );
}

const s = StyleSheet.create({
  sos: { borderRadius: 14, paddingVertical: 26, paddingHorizontal: 20, alignItems: "center" },
  sosT: { color: "#fff", fontSize: 24, fontWeight: "800", letterSpacing: -0.3 },
  sosS: { color: "#fff", opacity: 0.9, fontSize: 13, marginTop: 6, textAlign: "center" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tile: { width: "48.5%", flexGrow: 1, minHeight: 72, borderWidth: 1, borderRadius: 10, padding: 12, justifyContent: "space-between" },
});
