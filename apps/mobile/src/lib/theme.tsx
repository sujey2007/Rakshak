/**
 * Light / dark theme with a manual override that persists (AsyncStorage on native, localStorage on web).
 * Mode "system" follows the phone setting.
 */
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useColorScheme } from "react-native";

export const palette = {
  light: {
    bg: "#f6f7f9", surface: "#ffffff", surface2: "#f1f3f6", border: "#e3e6eb", borderStrong: "#cfd4dc",
    text: "#111827", text2: "#374151", muted: "#6b7280",
    brand: "#c8102e", brandSoft: "#fdecee", onBrand: "#ffffff",
    accent: "#1d4ed8", accentSoft: "#e8eefc",
    ok: "#047857", okSoft: "#e6f4ef", warn: "#b45309", warnSoft: "#fdf3e4",
  },
  dark: {
    bg: "#0e1116", surface: "#161a21", surface2: "#1d222b", border: "#2a303b", borderStrong: "#3a4250",
    text: "#f3f4f6", text2: "#d1d5db", muted: "#9aa3b2",
    brand: "#ef4459", brandSoft: "#3a1820", onBrand: "#ffffff",
    accent: "#7aa2ff", accentSoft: "#1b2640",
    ok: "#34d399", okSoft: "#12302a", warn: "#fbbf24", warnSoft: "#33270f",
  },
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
