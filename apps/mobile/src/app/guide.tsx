import { router, useLocalSearchParams } from "expo-router";
import * as Speech from "expo-speech";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { Badge, Banner, Body, Button, Card, Label, Screen } from "@/components/ui";
import { api, type Answer } from "@/lib/api";
import { F, useTheme } from "@/lib/theme";
import cards from "@/data/cards.json";

const DOC = "WHO-ICRC Basic Emergency Care (2018)";
type Shown = { title?: string; note?: string; matched?: boolean; steps: { text: string; page: number }[] };

/** Cards are bundled in the app, so they work with no network. Typed questions need the server. */
function fromCard(id: string): Shown | null {
  const k = cards.find((x) => x.id === id);
  return k ? { title: k.title, note: k.note, steps: k.steps } : null;
}

export default function Guide() {
  const { c } = useTheme();
  const params = useLocalSearchParams<{ card?: string; incident?: string }>();
  const [shown, setShown] = useState<Shown | null>(params.card ? fromCard(params.card) : null);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; legal?: boolean } | null>(null);
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => () => { Speech.stop(); }, []);
  useEffect(() => {
    if (shown && params.incident) api.patch(params.incident, { stages: ["aid_started"] }).catch(() => {});
  }, [shown, params.incident]);

  async function ask() {
    if (!q.trim()) return;
    setBusy(true); setMsg(null);
    try {
      const a: Answer = await api.ask(q.trim(), params.incident);
      if (a.status === "ok") {
        setShown({
          title: a.title, note: a.note, matched: true,
          steps: a.steps.map((s) => ({ text: s.text, page: a.sources.find((x) => x.n === s.cite)?.page ?? 0 })),
        });
      } else {
        setShown(null);
        setMsg({ text: a.message, legal: a.legal });
      }
    } catch {
      setMsg({ text: "Can't reach the server, so typed questions won't work right now. The cards below work offline." });
    } finally {
      setBusy(false);
    }
  }

  function speak() {
    if (!shown) return;
    if (speaking) { Speech.stop(); setSpeaking(false); return; }
    setSpeaking(true);
    Speech.speak(shown.steps.map((s, i) => `Step ${i + 1}. ${s.text}`).join(" "), { rate: 0.95, onDone: () => setSpeaking(false), onStopped: () => setSpeaking(false) });
  }

  return (
    <Screen title="First aid">
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {cards.map((k) => {
          const on = shown?.title === k.title && !shown.matched;
          return (
            <Pressable key={k.id} onPress={() => { setMsg(null); setShown(fromCard(k.id)); }}
              style={{ paddingHorizontal: 12, height: 36, borderRadius: 18, borderWidth: 1, justifyContent: "center",
                backgroundColor: on ? c.text : c.surface, borderColor: on ? c.text : c.border }}>
              <Text style={{ fontFamily: F.displaySemi, color: on ? c.bg : c.text, fontSize: 16 }}>{k.title.split(" — ")[0]}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={{ flexDirection: "row", gap: 8 }}>
        <TextInput value={q} onChangeText={setQ} onSubmitEditing={ask} returnKeyType="search" placeholder="Describe what you see…"
          placeholderTextColor={c.muted}
          style={{ flex: 1, height: 48, borderRadius: 10, borderWidth: 1, borderColor: c.borderStrong, backgroundColor: c.surface, color: c.text, paddingHorizontal: 12, fontSize: 15 }} />
        <Button label="Ask" kind="primary" loading={busy} onPress={ask} style={{ minHeight: 48 }} />
      </View>

      {msg ? (
        <Card>
          <Body style={{ color: c.text }}>{msg.text}</Body>
          {msg.legal ? <Button label="Open Good Samaritan rights" onPress={() => router.push("/samaritan")} style={{ marginTop: 10 }} /> : null}
        </Card>
      ) : null}

      {shown ? (
        <Card title={shown.title ?? "From the WHO manual"} right={<Pressable onPress={speak} hitSlop={8}><Text style={{ fontFamily: F.displaySemi, color: c.accent }}>{speaking ? "Stop" : "Read aloud"}</Text></Pressable>}>
          {shown.matched ? <View style={{ marginBottom: 10 }}><Badge label={`Matched your question to: ${shown.title ?? "manual search"}`} tone="info" /></View> : null}
          {shown.matched ? <Body muted style={{ marginBottom: 10 }}>Not what you meant? Pick a card above instead.</Body> : null}
          <View style={{ gap: 12 }}>
            {shown.steps.map((s, i) => (
              <View key={i} style={{ flexDirection: "row", gap: 10 }}>
                <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: c.brandSoft, alignItems: "center", justifyContent: "center", marginTop: 1 }}>
                  <Text style={{ fontFamily: F.display, color: c.brand, fontSize: 15 }}>{i + 1}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: c.text, fontSize: 15, lineHeight: 22 }}>{s.text}</Text>
                  <Text style={{ color: c.muted, fontSize: 12, marginTop: 2 }}>{DOC}, PDF p. {s.page}</Text>
                </View>
              </View>
            ))}
          </View>
          {shown.note ? <View style={{ marginTop: 12 }}><Banner tone="info" text={shown.note} /></View> : null}
        </Card>
      ) : !msg ? (
        <Card>
          <Label>How this works</Label>
          <Body>Tap a situation above, or describe it in your own words. Every step is quoted word for word from the WHO-ICRC Basic Emergency Care manual, with the page it comes from.</Body>
        </Card>
      ) : null}

      <Banner text="Call 108 first if you haven't. Don't move someone who may have a neck or back injury unless they are in danger where they lie." />
    </Screen>
  );
}
