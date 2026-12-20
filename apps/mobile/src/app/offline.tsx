import { router, useLocalSearchParams } from "expo-router";
import { Linking, Platform, Text } from "react-native";
import { Banner, Body, Button, Card, Screen, mono } from "@/components/ui";
import { smsBody } from "@/lib/location";
import { useTheme } from "@/lib/theme";

/** Zero-network mode: no data connection, so fall back to a plain SMS and a phone call. */
export default function Offline() {
  const { c } = useTheme();
  const { lat, lon, demo, what } = useLocalSearchParams<{ lat: string; lon: string; demo?: string; what?: string }>();
  const body = smsBody({ lat: Number(lat), lon: Number(lon), demo: demo === "1" }, what ?? "Road crash, injured person");
  const sep = Platform.OS === "ios" ? "&" : "?";

  return (
    <Screen title="No data connection">
      <Banner tone="crit" text="We couldn't reach the server. SMS and voice calls still work on a weak signal." />
      <Button label="Call 108" kind="danger" onPress={() => Linking.openURL("tel:108")} style={{ minHeight: 56 }} />
      <Card title="SMS with your location">
        <Text selectable style={{ color: c.text, fontFamily: mono, fontSize: 13, lineHeight: 19 }}>{body}</Text>
        <Body muted style={{ marginTop: 8 }}>{body.length} characters. Send to a family member or local emergency contact.</Body>
        <Button label="Open SMS app" kind="primary" onPress={() => Linking.openURL(`sms:${sep}body=${encodeURIComponent(body)}`)} style={{ marginTop: 12 }} />
      </Card>
      {demo === "1" ? <Banner tone="info" text="Sample location shown because location permission was unavailable." /> : null}
      <Button label="First-aid cards (work offline)" onPress={() => router.push("/guide")} />
    </Screen>
  );
}
