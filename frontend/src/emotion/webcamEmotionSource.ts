import * as faceapi from "@vladmandic/face-api";
import { emotionAdapter } from "@/services/emotionAdapter";

/* ---------------------------------------------
   STATE
---------------------------------------------- */

let stream: MediaStream | null = null;
let videoEl: HTMLVideoElement | null = null;
let intervalId: number | null = null;
let started = false;
let modelsLoaded = false;
let modelLoadFailed = false;

/* ---------------------------------------------
   LOAD FACE-API MODELS (ONCE)
---------------------------------------------- */

async function loadFaceApiModels() {
  if (modelsLoaded) return;
  if (modelLoadFailed) throw new Error("[WebcamEmotion] Model loading previously failed \u2014 skipping retry");

  console.log("[WebcamEmotion] Loading face-api models...");

  const MODEL_URL = "/models/emotion";

  try {
    await faceapi.nets.ssdMobilenetv1.loadFromUri(MODEL_URL);
    await faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL);
    modelsLoaded = true;
    console.log("[WebcamEmotion] Face-api models loaded");
  } catch (err) {
    modelLoadFailed = true;
    console.error("[WebcamEmotion] Model loading failed (tensor/shard corruption?):", err);
    throw err;
  }
}

/* ---------------------------------------------
   VIDEO SETUP
---------------------------------------------- */

function createHiddenVideo(): HTMLVideoElement {
  const video = document.createElement("video");
  video.autoplay = true;
  video.muted = true;
  video.playsInline = true;
  video.style.display = "none";
  document.body.appendChild(video);
  return video;
}

/* ---------------------------------------------
   START
---------------------------------------------- */

export async function startWebcamEmotionSource(): Promise<void> {
  if (started) return;
  started = true;

  console.log("[WebcamEmotion] Starting webcam emotion source");

  try {
    // 1️⃣ Load face-api models FIRST
    await loadFaceApiModels();

    // 2️⃣ Create video
    videoEl = createHiddenVideo();

    // 3️⃣ Camera
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user" },
      audio: false,
    });

    videoEl.srcObject = stream;

    await new Promise<void>((resolve) => {
      videoEl!.onloadedmetadata = () => resolve();
    });

    console.log("[WebcamEmotion] Camera initialized");

    // 4️⃣ Sample every 5s
    intervalId = window.setInterval(async () => {
      if (!videoEl) return;

      try {
        const detection = await faceapi
          .detectSingleFace(
            videoEl,
            new faceapi.SsdMobilenetv1Options()
          )
          .withFaceExpressions();

        if (!detection) return;

        const [emotion, confidence] = Object.entries(
          detection.expressions
        ).sort((a, b) => b[1] - a[1])[0];

        console.log("[WebcamEmotion] Emotion detected:", emotion, "confidence:", confidence.toFixed(3));

        emotionAdapter.pushSignal({
          label: emotion as any,
          confidence: Number(confidence.toFixed(3)),
        });
      } catch (err) {
        console.warn("[WebcamEmotion] Detection error:", err);
      }
    }, 5000);
  } catch (err) {
    console.error("[WebcamEmotion] Failed to start:", err);
    stopWebcamEmotionSource();
    started = false;
    throw err;
  }
}

/* ---------------------------------------------
   STOP
---------------------------------------------- */

export function stopWebcamEmotionSource(): void {
  console.log("[WebcamEmotion] Stopping webcam emotion source");

  if (intervalId) {
    clearInterval(intervalId);
    intervalId = null;
  }

  if (stream) {
    stream.getTracks().forEach((t) => t.stop());
    stream = null;
  }

  if (videoEl) {
    videoEl.srcObject = null;
    videoEl.remove();
    videoEl = null;
  }

  started = false;
}
