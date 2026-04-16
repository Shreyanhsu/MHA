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

const MODEL_URL = "/models";
const VIDEO_WIDTH = 640;
const VIDEO_HEIGHT = 480;

/* ---------------------------------------------
   LOAD FACE-API MODELS (ONCE)
---------------------------------------------- */

async function loadFaceApiModels() {
  if (modelsLoaded) return;
  if (modelLoadFailed) throw new Error("[WebcamEmotion] Model loading previously failed — skipping retry");

  console.log("[WebcamEmotion] Loading face-api models from", MODEL_URL);

  try {
    // Verify model manifest is accessible before loading
    const check = await fetch(`${MODEL_URL}/tiny_face_detector_model-weights_manifest.json`);
    if (!check.ok) throw new Error(`Model manifest not found at ${MODEL_URL} (HTTP ${check.status})`);

    await faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL);
    console.log("[WebcamEmotion] tinyFaceDetector loaded");

    await faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL);
    console.log("[WebcamEmotion] faceExpressionNet loaded");

    modelsLoaded = true;
    console.log("[WebcamEmotion] ✅ Models loaded successfully");
  } catch (err) {
    modelLoadFailed = true;
    console.error("[WebcamEmotion] ❌ Model loading failed:", err);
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
  video.width = VIDEO_WIDTH;
  video.height = VIDEO_HEIGHT;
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
    // 1. Load face-api models FIRST
    await loadFaceApiModels();

    // 2. Create hidden video element with correct dimensions
    videoEl = createHiddenVideo();

    // 3. Request camera
    console.log("[WebcamEmotion] Requesting camera access...");
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user", width: VIDEO_WIDTH, height: VIDEO_HEIGHT },
      audio: false,
    });

    videoEl.srcObject = stream;

    await new Promise<void>((resolve, reject) => {
      videoEl!.onloadedmetadata = () => resolve();
      videoEl!.onerror = (e) => reject(new Error(`Video element error: ${e}`));
    });

    await videoEl.play();
    console.log("[WebcamEmotion] ✅ Camera initialized — size:", videoEl.videoWidth, "x", videoEl.videoHeight);

    // 4. Sample every 5s
    intervalId = window.setInterval(async () => {
      if (!videoEl || videoEl.readyState < 2) return;

      try {
        const detection = await faceapi
          .detectSingleFace(videoEl, new faceapi.TinyFaceDetectorOptions())
          .withFaceExpressions();

        if (!detection) {
          console.log("[WebcamEmotion] No face detected in frame");
          return;
        }

        const [emotion, confidence] = Object.entries(
          detection.expressions
        ).sort((a, b) => b[1] - a[1])[0];

        console.log("[WebcamEmotion] Emotion detected:", emotion, "confidence:", confidence.toFixed(3));

        emotionAdapter.pushSignal({
          label: emotion as any,
          confidence: Number(confidence.toFixed(3)),
        });
      } catch (err) {
        console.warn("[WebcamEmotion] Detection error (non-fatal):", err);
      }
    }, 5000);

    console.log("[WebcamEmotion] Detection interval started (every 5s)");
  } catch (err) {
    console.error("[WebcamEmotion] ❌ Failed to start — stopping cleanly:", err);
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
