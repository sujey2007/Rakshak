import { WebView } from "react-native-webview";

/** Native: in-app browser view with camera access for the CPR coach. */
export default function Embed({ url }: { url: string }) {
  return (
    <WebView source={{ uri: url }} style={{ flex: 1 }} mediaCapturePermissionGrantType="grant"
      allowsInlineMediaPlayback mediaPlaybackRequiresUserAction={false} javaScriptEnabled />
  );
}
