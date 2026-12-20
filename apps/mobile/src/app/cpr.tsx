import { useLocalSearchParams } from "expo-router";
import { View } from "react-native";
import Embed from "@/components/Embed";
import { Banner, Screen } from "@/components/ui";
import { API } from "@/lib/api";

/**
 * The CPR coach runs MediaPipe pose tracking on-device inside a browser engine, served by apps/web at /coach.
 * Native shows it in a WebView with camera access; web shows it in an iframe.
 */
export default function Cpr() {
  const { incident } = useLocalSearchParams<{ incident?: string }>();
  const url = `${API}/coach?embed=1${incident ? `&incident=${incident}` : ""}`;
  return (
    <Screen title="CPR coach" scroll={false}>
      <Banner tone="crit" text="Only if the person is unresponsive and not breathing normally. Call 108 first and put the phone on speaker." />
      <View style={{ flex: 1, minHeight: 560, borderRadius: 12, overflow: "hidden" }}>
        <Embed url={url} />
      </View>
    </Screen>
  );
}
