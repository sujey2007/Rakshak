import { createElement } from "react";

/** Web: a plain iframe (react-native-webview has no web support). */
export default function Embed({ url }: { url: string }) {
  return createElement("iframe", { src: url, title: "CPR coach", allow: "camera; microphone; autoplay", style: { border: 0, width: "100%", height: "100%", minHeight: 560 } });
}
