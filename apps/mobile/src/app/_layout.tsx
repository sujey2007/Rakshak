import { DarkTheme, DefaultTheme, Stack, ThemeProvider as NavTheme } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";
import { useFonts, Barlow_400Regular, Barlow_500Medium, Barlow_600SemiBold } from "@expo-google-fonts/barlow";
import { BarlowCondensed_600SemiBold, BarlowCondensed_700Bold, BarlowCondensed_800ExtraBold } from "@expo-google-fonts/barlow-condensed";
import { StatusBar } from "expo-status-bar";
import { ThemeProvider, useTheme } from "@/lib/theme";
import { CrashWatcher } from "@/lib/crash";

SplashScreen.preventAutoHideAsync().catch(() => {});

function Nav() {
  const { c, scheme } = useTheme();
  const [loaded, failed] = useFonts({
    Barlow_400Regular, Barlow_500Medium, Barlow_600SemiBold,
    BarlowCondensed_600SemiBold, BarlowCondensed_700Bold, BarlowCondensed_800ExtraBold,
  });
  const ready = loaded || !!failed; // if a font fails, carry on with the system font rather than block an emergency app
  useEffect(() => { if (ready) SplashScreen.hideAsync().catch(() => {}); }, [ready]);
  if (!ready) return null;
  const base = scheme === "dark" ? DarkTheme : DefaultTheme;
  return (
    <NavTheme value={{ ...base, colors: { ...base.colors, background: c.bg, card: c.surface, text: c.text, border: c.border, primary: c.brand } }}>
      <StatusBar style={scheme === "dark" ? "light" : "dark"} />
      <CrashWatcher />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }}>
        <Stack.Screen name="detect" options={{ presentation: "fullScreenModal", gestureEnabled: false }} />
      </Stack>
    </NavTheme>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <Nav />
    </ThemeProvider>
  );
}
