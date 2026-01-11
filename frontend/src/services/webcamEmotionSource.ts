// src/services/webcamEmotionSource.ts

import * as tf from "@tensorflow/tfjs";
import { emotionAdapter } from "@/services/emotionAdapter";
import {
  loadEmotionModel,
  inferEmotion,
} from "@/services/tfEmotionModel";

/* -------------------------------------------------
   CONFIG (LOCKED)
------------------------------------------------- */

const FRAME_SAMPLE_RATE = 12; // every N frames
const IS_DEV = import.meta.env.DEV;

/* -------------------------------------------------
   INTERNAL STATE (SINGLETON)
------------------------------------------------- */

let stream: MediaStream | null = null;
let videoEl: HTMLVideoElement | null = null;

let isRunning = false;
let frameCount = 0;
let rafId: number | null = null;

/* -------------------------------------------------
   UTIL
------------------------------------------------- */

function log(...args: any[]) {
  if (IS_DEV) console.log("[WebcamEmotion]", ...args);
}

/* -------------------------------------------------
   START CAMERA + FRAME LOOP
------------------------------------------------- */

export async function startWebcamEmotionSource(): Promise<void> {
  if (isRunning) {
    log("Already running, start ignored");
    return;
  }

  log("Starting webcam emotion source");

  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: "user",
        width: { ideal: 640 },
        height: { ideal: 480 },
      },
      audio: false,
    });
  } catch (err) {
    log("Camera permission denied or unavailable", err);
    return; // ❗ must never block assessment
  }

  videoEl = document.createElement("video");
  videoEl.srcObject = stream;
  videoEl.autoplay = true;
  videoEl.playsInline = true;
  videoEl.muted = true;

  await videoEl.play();

  // 🔥 Load TF model ONCE
  await loadEmotionModel();

  isRunning = true;
  frameCount = 0;

  rafId = requestAnimationFrame(frameLoop);

  log("Webcam emotion source started");
}

/* -------------------------------------------------
   FRAME LOOP
------------------------------------------------- */

function frameLoop() {
  if (!isRunning || !videoEl) return;

  frameCount++;

  if (frameCount % FRAME_SAMPLE_RATE === 0) {
    emitEmotionFromFrame();
  }

  rafId = requestAnimationFrame(frameLoop);
}

/* -------------------------------------------------
   EMOTION INFERENCE (REAL PIPELINE)
------------------------------------------------- */

async function emitEmotionFromFrame() {
  if (!videoEl) return;

  // Convert frame → tensor
  const tensor = tf.browser
    .fromPixels(videoEl)
    .resizeBilinear([48, 48])
    .mean(2)               // grayscale
    .expandDims(0)         // batch
    .expandDims(-1)        // channel
    .toFloat()
    .div(255);

  try {
    const result = await inferEmotion(tensor);

    emotionAdapter.pushSignal({
      label: result.label as any,
      confidence: result.confidence,
    });

    log("Emotion inferred:", result.label, result.confidence);
  } catch (err) {
    log("Emotion inference failed", err);
  } finally {
    tf.dispose(tensor);
  }
}

/* -------------------------------------------------
   STOP CAMERA + LOOP
------------------------------------------------- */

export function stopWebcamEmotionSource(): void {
  if (!isRunning) return;

  log("Stopping webcam emotion source");

  isRunning = false;

  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }

  if (videoEl) {
    videoEl.pause();
    videoEl.srcObject = null;
    videoEl.remove();
    videoEl = null;
  }

  if (stream) {
    stream.getTracks().forEach((track) => track.stop());
    stream = null;
  }

  frameCount = 0;

  log("Webcam emotion source stopped");
}
