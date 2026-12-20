// Copies the MediaPipe runtime into public/ so the CPR coach does not depend on a CDN.
import { cpSync, existsSync } from "node:fs";

const src = "node_modules/@mediapipe/tasks-vision/wasm";
if (existsSync(src)) {
  cpSync(src, "public/mediapipe", { recursive: true });
  console.log("MediaPipe wasm copied to public/mediapipe");
}
