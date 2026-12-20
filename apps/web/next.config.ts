import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // On-device embeddings use native ONNX bindings: load them from node_modules, don't bundle.
  devIndicators: false, // no floating dev badge in demo recordings
  serverExternalPackages: ["@huggingface/transformers", "onnxruntime-node", "unpdf"],
};

export default nextConfig;
