import { router } from "expo-router";
import type { ReactNode } from "react";
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Text, View, type TextStyle, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/lib/theme";

export const mono = Platform.select({ ios: "Menlo", android: "monospace", default: "ui-monospace, Consolas, monospace" });

/** Page shell: header, scrollable body capped at phone width on web, footer. */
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

function Header({ title, back, top }: { title?: string; back: boolean; top: number }) {
  const { c } = useTheme();
  return (
    <View style={[s.header, { paddingTop: top + 10, backgroundColor: c.surface, borderBottomColor: c.border }]}>
      <View style={s.headerRow}>
        {back ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} style={[s.iconBtn, { borderColor: c.border }]} hitSlop={8}>
            <Text style={{ color: c.text, fontSize: 18, marginTop: -2 }}>‹</Text>
          </Pressable>
        ) : (
          <Logo />
        )}
        <View style={{ flex: 1 }}>
          <Text style={[s.hTitle, { color: c.text }]} numberOfLines={1}>{title ?? "Golden Hour Copilot"}</Text>
          {!back && <Text style={{ color: c.muted, fontSize: 12 }}>Road crash first response</Text>}
        </View>
        <ThemeToggle />
      </View>
    </View>
  );
}

export function Logo({ size = 32 }: { size?: number }) {
  const { c } = useTheme();
  return (
    <View style={{ width: size, height: size, borderRadius: 8, backgroundColor: c.brand, alignItems: "center", justifyContent: "center" }}>
      <View style={{ width: size * 0.5, height: size * 0.5, borderRadius: size, borderWidth: 2, borderColor: "#fff" }}>
        <View style={{ position: "absolute", left: size * 0.2 - 3, top: 2, width: 2, height: size * 0.18, backgroundColor: "#fff" }} />
        <View style={{ position: "absolute", left: size * 0.2 - 3, top: size * 0.18, width: size * 0.13, height: 2, backgroundColor: "#fff" }} />
      </View>
    </View>
  );
}

export function ThemeToggle() {
  const { c, scheme, toggle } = useTheme();
  return (
    <Pressable onPress={toggle} accessibilityRole="button" accessibilityLabel={`Switch to ${scheme === "dark" ? "light" : "dark"} theme`}
      style={[s.toggle, { borderColor: c.border, backgroundColor: c.surface2 }]} hitSlop={6}>
      <Text style={{ color: c.text2, fontSize: 12, fontWeight: "600" }}>{scheme === "dark" ? "Light" : "Dark"}</Text>
    </Pressable>
  );
}

export function Footer() {
  const { c } = useTheme();
  return (
    <View style={[s.footer, { borderTopColor: c.border }]}>
      <Text style={{ color: c.muted, fontSize: 11, textAlign: "center" }}>Developed by Team Code Titans: Sujey, Gokul S V, Raghunath Balaji, Balaji · © 2026 Code Titans. All rights reserved.</Text>
      <Text style={{ color: c.muted, fontSize: 11, textAlign: "center", marginTop: 2 }}>Not a substitute for emergency services. In India, call 108.</Text>
    </View>
  );
}

export function Card({ children, style, title, right }: { children: ReactNode; style?: ViewStyle; title?: string; right?: ReactNode }) {
  const { c } = useTheme();
  return (
    <View style={[s.card, { backgroundColor: c.surface, borderColor: c.border }, style]}>
      {title ? (
        <View style={[s.cardH, { borderBottomColor: c.border }]}>
          <Text style={{ color: c.text, fontWeight: "600", fontSize: 14, flex: 1 }}>{title}</Text>
          {right}
        </View>
      ) : null}
      <View style={{ padding: 14 }}>{children}</View>
    </View>
  );
}

type BtnKind = "primary" | "danger" | "secondary" | "ghost";
export function Button({ label, onPress, kind = "secondary", disabled, loading, style, sub }: {
  label: string; onPress?: () => void; kind?: BtnKind; disabled?: boolean; loading?: boolean; style?: ViewStyle; sub?: string;
}) {
  const { c } = useTheme();
  const bg = { primary: c.accent, danger: c.brand, secondary: c.surface, ghost: "transparent" }[kind];
  const fg = kind === "primary" || kind === "danger" ? "#fff" : c.text;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} disabled={disabled || loading}
      style={({ pressed }) => [s.btn, { backgroundColor: bg, borderColor: kind === "secondary" ? c.borderStrong : bg, opacity: disabled ? 0.5 : pressed ? 0.85 : 1 }, style]}>
      {loading ? <ActivityIndicator color={fg} /> : (
        <View style={{ alignItems: "center" }}>
          <Text style={{ color: fg, fontWeight: "600", fontSize: 15 }}>{label}</Text>
          {sub ? <Text style={{ color: fg, opacity: 0.85, fontSize: 12, marginTop: 2 }}>{sub}</Text> : null}
        </View>
      )}
    </Pressable>
  );
}

export function Badge({ label, tone = "neutral" }: { label: string; tone?: "neutral" | "crit" | "ok" | "warn" | "info" }) {
  const { c } = useTheme();
  const map = { neutral: [c.surface2, c.text2], crit: [c.brandSoft, c.brand], ok: [c.okSoft, c.ok], warn: [c.warnSoft, c.warn], info: [c.accentSoft, c.accent] } as const;
  const [bg, fg] = map[tone];
  return (
    <View style={{ backgroundColor: bg, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3, alignSelf: "flex-start" }}>
      <Text style={{ color: fg, fontSize: 11, fontWeight: "600" }}>{label}</Text>
    </View>
  );
}

export function Label({ children, style }: { children: ReactNode; style?: TextStyle }) {
  const { c } = useTheme();
  return <Text style={[{ color: c.muted, fontSize: 12, fontWeight: "600", textTransform: "uppercase", letterSpacing: 0.4, marginBottom: 6 }, style]}>{children}</Text>;
}

export function Body({ children, style, muted }: { children: ReactNode; style?: TextStyle; muted?: boolean }) {
  const { c } = useTheme();
  return <Text style={[{ color: muted ? c.muted : c.text2, fontSize: 14, lineHeight: 20 }, style]}>{children}</Text>;
}

export function Banner({ text, tone = "warn" }: { text: string; tone?: "warn" | "info" | "crit" }) {
  const { c } = useTheme();
  const [bg, fg] = tone === "crit" ? [c.brandSoft, c.brand] : tone === "info" ? [c.accentSoft, c.accent] : [c.warnSoft, c.warn];
  return (
    <View style={{ backgroundColor: bg, borderRadius: 8, padding: 10, marginBottom: 12 }}>
      <Text style={{ color: fg, fontSize: 13, lineHeight: 18 }}>{text}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  inner: { width: "100%", maxWidth: 560, alignSelf: "center", padding: 16, gap: 12, flexGrow: 1 },
  header: { borderBottomWidth: StyleSheet.hairlineWidth, paddingHorizontal: 16, paddingBottom: 10 },
  headerRow: { flexDirection: "row", alignItems: "center", gap: 10, width: "100%", maxWidth: 560, alignSelf: "center" },
  hTitle: { fontSize: 16, fontWeight: "700" },
  iconBtn: { width: 32, height: 32, borderRadius: 8, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  toggle: { paddingHorizontal: 10, height: 30, borderRadius: 8, borderWidth: 1, justifyContent: "center" },
  footer: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 12, marginTop: "auto" },
  card: { borderWidth: 1, borderRadius: 12, overflow: "hidden" },
  cardH: { flexDirection: "row", alignItems: "center", paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  btn: { minHeight: 48, borderRadius: 10, borderWidth: 1, paddingHorizontal: 16, paddingVertical: 10, alignItems: "center", justifyContent: "center" },
});
