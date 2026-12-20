/**
 * On-device sentence embeddings (all-MiniLM-L6-v2, quantised, ~23 MB) via Transformers.js.
 * Downloaded once into ./models, then works fully offline. Vectors are L2-normalised, so the
 * dot product is the cosine similarity.
 */
import path from "node:path";
import { env, pipeline, type FeatureExtractionPipeline } from "@huggingface/transformers";

env.cacheDir = path.join(process.cwd(), "models");
const MODEL = "Xenova/all-MiniLM-L6-v2";

let extractor: Promise<FeatureExtractionPipeline> | null = null;

export async function embed(texts: string[]): Promise<Float32Array[]> {
  extractor ??= pipeline("feature-extraction", MODEL, { dtype: "q8" }) as Promise<FeatureExtractionPipeline>;
  const fx = await extractor;
  const out = await fx(texts, { pooling: "mean", normalize: true });
  const dim = out.dims[out.dims.length - 1];
  const data = out.data as Float32Array;
  return texts.map((_, i) => data.slice(i * dim, (i + 1) * dim));
}

export function dot(a: ArrayLike<number>, b: ArrayLike<number>): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}
