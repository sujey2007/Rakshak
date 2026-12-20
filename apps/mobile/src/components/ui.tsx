import { router } from "expo-router";
import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View, type TextStyle, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { F, useTheme } from "@/lib/theme";

/** Times, IDs and SMS text: condensed signage figures that all have the same width. */
export const mono = F.displaySemi;

/** Page shell: header with a lane marking under it, scrollable body capped at phone width on web, footer. */
export function Screen({ title, back = true, children, scroll = true }: { title?: string; back?: boolean; children: ReactNode; scroll?: boolean }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const body = (
    <View style={s.inner}>
      {children}
      <Footer />
    </View>
  );
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Header title={title} back={back} top={insets.top} />
      {scroll ? (
        <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 16 }} keyboardShouldPersistTaps="handled">{body}</ScrollView>
      ) : (
        <View style={{ flex: 1, paddingBottom: insets.bottom }}>{body}</View>
      )}
    </View>
  );
}

/** Yellow dashed centre line, as painted on Indian highways. */
export function Lane({ color }: { color?: string }) {
  const { c } = useTheme();
  return (
    <View style={s.lane}>
      {Array.from({ length: 64 }, (_, i) => <View key={i} style={[s.dash, { backgroundColor: color ?? c.sign }]} />)}
    </View>
  );
}

/** Diagonal hazard stripes, used on the SOS button. */
export function Hazard({ a = "#ffc21a", b = "#16140f", height = 12 }: { a?: string; b?: string; height?: number }) {
  return (
    <View style={{ height, flexDirection: "row", overflow: "hidden", backgroundColor: b }}>
      {Array.from({ length: 40 }, (_, i) => (
        <View key={i} style={{ width: height, height: height * 3, marginTop: -height, marginRight: height, backgroundColor: a, transform: [{ skewX: "-40deg" }] }} />
      ))}
    </View>
  );
}

function Header({ title, back, top }: { title?: string; back: boolean; top: number }) {
  const { c } = useTheme();
  return (
    <View style={{ backgroundColor: c.surface }}>
      <View style={[s.header, { paddingTop: top + 10 }]}>
        <View style={s.headerRow}>
          {back ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}
              style={[s.iconBtn, { borderColor: c.borderStrong }]} hitSlop={8}>
              <Text style={{ color: c.text, fontSize: 24, lineHeight: 26, marginTop: -3, fontFamily: F.display }}>‹</Text>
            </Pressable>
          ) : (
            <Logo />
          )}
          <View style={{ flex: 1 }}>
            <Text style={[s.hTitle, { color: c.text }]} numberOfLines={1}>{title ?? "Golden Hour Copilot"}</Text>
            {!back && <Text style={{ color: c.muted, fontSize: 13, fontFamily: F.body }}>Road crash first response</Text>}
          </View>
          <ThemeToggle />
        </View>
      </View>
      <Lane />
    </View>
  );
}

/** A clock face on an emergency-red plate, with the first quarter hour marked in road-sign yellow. */
export function Logo({ size = 34 }: { size?: number }) {
  const { c } = useTheme();
  const d = size * 0.64;
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.22, backgroundColor: c.brand, alignItems: "center", justifyContent: "center" }}>
      <View style={{ width: d, height: d, borderRadius: d, backgroundColor: "#fff", overflow: "hidden" }}>
        <View style={{ position: "absolute", left: d / 2, top: 0, width: d / 2, height: d / 2, backgroundColor: c.sign }} />
        <View style={{ position: "absolute", left: d / 2 - 1.25, top: d * 0.18, width: 2.5, height: d * 0.34, backgroundColor: "#16140f", borderRadius: 2 }} />
        <View style={{ position: "absolute", left: d / 2 - 1.25, top: d / 2 - 1.25, width: d * 0.28, height: 2.5, backgroundColor: "#16140f", borderRadius: 2 }} />
      </View>
    </View>
  );
}

export function ThemeToggle() {
  const { c, scheme, toggle } = useTheme();
  return (
    <Pressable onPress={toggle} accessibilityRole="button" accessibilityLabel={`Switch to ${scheme === "dark" ? "day" : "night"} theme`}
      style={[s.toggle, { borderColor: c.borderStrong }]} hitSlop={6}>
      <Text style={{ color: c.text2, fontSize: 15, fontFamily: F.displaySemi }}>{scheme === "dark" ? "Day" : "Night"}</Text>
    </Pressable>
  );
}

export function Footer() {
  const { c } = useTheme();
  return (
    <View style={s.footer}>
      <Lane color={c.border} />
      <Text style={{ color: c.muted, fontSize: 12, textAlign: "center", fontFamily: F.body, marginTop: 12 }}>Developed by Team Code Titans: Sujey, Gokul S V, Raghunath Balaji, Balaji · © 2026 Code Titans. All rights reserved.</Text>
      <Text style={{ color: c.muted, fontSize: 12, textAlign: "center", marginTop: 2, fontFamily: F.bodyMed }}>Not a substitute for emergency services. In India, call 108.</Text>
    </View>
  );
}

export function Card({ children, style, title, right }: { children: ReactNode; style?: ViewStyle; title?: string; right?: ReactNode }) {
  const { c } = useTheme();
  return (
    <View style={[s.card, { backgroundColor: c.surface, borderColor: c.border }, style]}>
      {title ? (
        <View style={[s.cardH, { borderBottomColor: c.border }]}>
          <Text style={{ color: c.text, fontFamily: F.display, fontSize: 20, flex: 1 }}>{title}</Text>
          {right}
        </View>
      ) : null}
      <View style={{ padding: 14 }}>{children}</View>
    </View>
  );
}

type BtnKind = "primary" | "danger" | "secondary" | "ghost";
export function Button({ label, onPress, kind = "secondary", disabled, loading, style, sub, color }: {
  label: string; onPress?: () => void; kind?: BtnKind; disabled?: boolean; loading?: boolean; style?: ViewStyle; sub?: string; color?: string;
}) {
  const { c } = useTheme();
  const bg = { primary: c.text, danger: c.brand, secondary: c.surface, ghost: "transparent" }[kind];
  const fg = color ?? (kind === "primary" ? c.bg : kind === "danger" ? "#fff" : kind === "ghost" ? c.brand : c.text);
  return (
    <Pressable accessibilityRole="button" onPress={onPress} disabled={disabled || loading}
      style={({ pressed }) => [s.btn, { backgroundColor: bg, borderColor: kind === "secondary" ? c.borderStrong : bg,
        opacity: disabled ? 0.5 : 1, transform: [{ translateY: pressed ? 1 : 0 }] }, style]}>
      {loading ? <ActivityIndicator color={fg} /> : (
        <View style={{ alignItems: "center" }}>
          <Text style={{ color: fg, fontFamily: F.display, fontSize: 19 }}>{label}</Text>
          {sub ? <Text style={{ color: fg, opacity: 0.8, fontSize: 13, marginTop: 1, fontFamily: F.body }}>{sub}</Text> : null}
        </View>
      )}
    </Pressable>
  );
}

/** Small road-sign badges: solid for urgent states, outlined for the rest. */
export function Badge({ label, tone = "neutral" }: { label: string; tone?: "neutral" | "crit" | "ok" | "warn" | "info" }) {
  const { c } = useTheme();
  const map = { neutral: ["transparent", c.text2], crit: [c.brand, "#fff"], ok: [c.ok, "#fff"], warn: [c.sign, c.signInk], info: [c.accentSoft, c.accent] } as const;
  const [bg, fg] = map[tone];
  return (
    <View style={{ backgroundColor: bg, borderRadius: 4, borderWidth: 1.5, borderColor: tone === "neutral" ? c.borderStrong : bg,
      paddingHorizontal: 8, paddingVertical: 1, alignSelf: "flex-start" }}>
      <Text style={{ color: fg, fontSize: 14, fontFamily: F.displaySemi }}>{label}</Text>
    </View>
  );
}

export function Label({ children, style }: { children: ReactNode; style?: TextStyle }) {
  const { c } = useTheme();
  return <Text style={[{ color: c.text, fontSize: 20, fontFamily: F.display, marginBottom: 8 }, style]}>{children}</Text>;
}

export function Body({ children, style, muted }: { children: ReactNode; style?: TextStyle; muted?: boolean }) {
  const { c } = useTheme();
  return <Text style={[{ color: muted ? c.muted : c.text2, fontSize: 15, lineHeight: 22, fontFamily: F.body }, style]}>{children}</Text>;
}

export function Banner({ text, tone = "warn" }: { text: string; tone?: "warn" | "info" | "crit" }) {
  const { c } = useTheme();
  const [bg, fg, edge] = tone === "crit" ? [c.brandSoft, c.text, c.brand] : tone === "info" ? [c.surface, c.text2, c.accent] : [c.signSoft, c.text, c.sign];
  return (
    <View style={{ backgroundColor: bg, borderRadius: 6, padding: 12, marginBottom: 12, borderLeftWidth: 5, borderLeftColor: edge }}>
      <Text style={{ color: fg, fontSize: 14, lineHeight: 20, fontFamily: F.body }}>{text}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  inner: { width: "100%", maxWidth: 560, alignSelf: "center", padding: 16, gap: 14, flexGrow: 1 },
  header: { paddingHorizontal: 16, paddingBottom: 10 },
  headerRow: { flexDirection: "row", alignItems: "center", gap: 10, width: "100%", maxWidth: 560, alignSelf: "center" },
  hTitle: { fontSize: 22, fontFamily: F.display },
  iconBtn: { width: 38, height: 38, borderRadius: 6, borderWidth: 1.5, alignItems: "center", justifyContent: "center" },
  toggle: { paddingHorizontal: 12, height: 36, borderRadius: 6, borderWidth: 1.5, justifyContent: "center" },
  lane: { height: 4, flexDirection: "row", gap: 14, overflow: "hidden" },
  dash: { width: 26, height: 4 },
  footer: { paddingTop: 6, marginTop: "auto" },
  card: { borderWidth: 1, borderRadius: 6, overflow: "hidden" },
  cardH: { flexDirection: "row", alignItems: "center", paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: 1 },
  btn: { minHeight: 50, borderRadius: 6, borderWidth: 1.5, paddingHorizontal: 16, paddingVertical: 8, alignItems: "center", justifyContent: "center" },
});
