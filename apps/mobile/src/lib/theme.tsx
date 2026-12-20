/**
 * Light / dark theme with a manual override that persists (AsyncStorage on native, localStorage on web).
 * Mode "system" follows the phone setting.
 */
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useColorScheme } from "react-native";

/**
 * Road signage and 108 ambulance livery: signal red for emergencies, road-sign yellow for the golden-hour
 * clock, highway green for "in care". Day is white concrete; night is the same signs on asphalt.
 */
export const palette = {
  light: {
    bg: "#efeee9", surface: "#ffffff", surface2: "#f5f4f0", border: "#dedbd2", borderStrong: "#c4c0b5",
    text: "#16140f", text2: "#45423a", muted: "#77736a",
    brand: "#d7261e", brandSoft: "#fbe5e2", onBrand: "#ffffff",
    sign: "#ffc21a", signInk: "#16140f", signSoft: "#fff3cc",
    accent: "#1a56c4", accentSoft: "#e4ecfb",
    ok: "#0d7a4c", okSoft: "#e0f1e8", warn: "#b86a00", warnSoft: "#fdf0d8",
  },
  dark: {
    bg: "#121210", surface: "#1b1b19", surface2: "#232320", border: "#31302c", borderStrong: "#45433d",
    text: "#f2f0e9", text2: "#c4c0b5", muted: "#96928a",
    brand: "#ff4636", brandSoft: "#3a1714", onBrand: "#ffffff",
    sign: "#ffc21a", signInk: "#16140f", signSoft: "#3a2f0d",
    accent: "#6d9bff", accentSoft: "#1a2440",
    ok: "#35c486", okSoft: "#11301f", warn: "#ffb02e", warnSoft: "#3a2a0c",
  },
};

/** Barlow, a typeface drawn after road-sign lettering. Loaded in app/_layout.tsx. */
export const F = {
  body: "Barlow_400Regular",
  bodyMed: "Barlow_500Medium",
  bodyBold: "Barlow_600SemiBold",
  display: "BarlowCondensed_700Bold",
  displaySemi: "BarlowCondensed_600SemiBold",
  displayHeavy: "BarlowCondensed_800ExtraBold",
};
export type Colors = typeof palette.light;
type Mode = "system" | "light" | "dark";

const Ctx = createContext<{ c: Colors; scheme: "light" | "dark"; mode: Mode; toggle: () => void }>({
  c: palette.light, scheme: "light", mode: "system", toggle: () => {},
});

const KEY = "gh-theme";

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme() === "dark" ? "dark" : "light";
  const [mode, setMode] = useState<Mode>("system");
  useEffect(() => {
    AsyncStorage.getItem(KEY).then((v) => { if (v === "light" || v === "dark") setMode(v); }).catch(() => {});
  }, []);
  const scheme = mode === "system" ? system : mode;
  const value = useMemo(() => ({
    c: palette[scheme], scheme, mode,
    toggle: () => {
      const next = scheme === "dark" ? "light" : "dark";
      setMode(next);
      AsyncStorage.setItem(KEY, next).catch(() => {});
    },
  }), [scheme, mode]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useTheme = () => useContext(Ctx);
