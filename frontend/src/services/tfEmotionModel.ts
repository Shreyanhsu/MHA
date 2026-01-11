// src/services/tfEmotionModel.ts

import * as tf from "@tensorflow/tfjs";

let model: tf.GraphModel | null = null;
let isLoading = false;

/**
 * Load emotion model ONCE
 */
export async function loadEmotionModel(): Promise<void> {
  if (model || isLoading) return;

  isLoading = true;

  // Placeholder model URL (will be replaced in Phase B2)
  // For now, we just verify loading works
  const DUMMY_MODEL_URL =
    "https://storage.googleapis.com/tfjs-models/savedmodel/posenet/resnet50/float/model-stride16.json";

  model = await tf.loadGraphModel(DUMMY_MODEL_URL);

  isLoading = false;
}

/**
 * Run inference on a frame tensor
 * (TEMPORARY: returns neutral)
 */
export async function inferEmotion(
  _input: tf.Tensor
): Promise<{ label: string; confidence: number }> {
  // Real inference mapping comes in Phase B2
  return {
    label: "neutral",
    confidence: 0.2,
  };
}
