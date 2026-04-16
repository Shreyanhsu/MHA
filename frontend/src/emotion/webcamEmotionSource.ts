import { initHuman, detectEmotion } from "@/services/humanEmotion";
import { emotionAdapter } from "@/services/emotionAdapter";

/* ---------------------------------------------
   STATE
---------------------------------------------- */

let stream: MediaStream | null = null;
let videoEl: HTMLVideoElement | null = null;
let intervalId: number | null = null;
let started = false;

const VIDEO_WIDTH = 640;
const VIDEO_HEIGHT = 480;
const DETECTION_INTERVAL_MS = 5_000;

/* ---------------------------------------------
   START
---------------------------------------------- */

export async function startWebcamEmotionSource(): Promise<void> {
  if (started) return;
  started = true;

  console.log("[WebcamEmotion] Starting (@vladmandic/human)");

  try {
    // 1. Init Human — loads blazeface + emotion models, warms up (idempotent)
    await initHuman();

    // 2. Hidden video element
    videoEl = document.createElement("video");
    videoEl.autoplay = true;
    videoEl.muted = true;
    videoEl.playsInline = true;
    videoEl.width = VIDEO_WIDTH;
    videoEl.height = VIDEO_HEIGHT;
    videoEl.style.cssText = "position:fixed;top:-9999px;left:-9999px;width:1px;height:1px;";
    document.body.appendChild(videoEl);

    // 3. Camera
    console.log("[WebcamEmotion] Requesting camera access...");
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user", width: VIDEO_WIDTH, height: VIDEO_HEIGHT },
      audio: false,
    });

    videoEl.srcObject = stream;

    await new Promise<void>((resolve, reject) => {
      videoEl!.onloadedmetadata = () => resolve();
      videoEl!.onerror = (e) => reject(new Error(`Video error: ${e}`));
    });

    await videoEl.play();
    console.log("[WebcamEmotion] ✅ Camera ready —", videoEl.videoWidth, "x", videoEl.videoHeight);

    // 4. Detection loop
    intervalId = window.setInterval(async () => {
      if (!videoEl || videoEl.readyState < 2) return;

      try {
        const result = await detectEmotion(videoEl);
        if (!result) {
          console.log("[WebcamEmotion] No face detected");
          return;
        }

        console.log("[WebcamEmotion] Detected:", result.emotion, result.confidence);
        emotionAdapter.pushSignal({
          label: result.emotion as any,
          confidence: result.confidence,
        });
      } catch (err) {
        console.warn("[WebcamEmotion] Detection error (non-fatal):", err);
      }
    }, DETECTION_INTERVAL_MS);

    console.log("[WebcamEmotion] Detection interval started (every 5s)");
  } catch (err) {
    console.error("[WebcamEmotion] ❌ Failed to start:", err);
    stopWebcamEmotionSource();
    started = false;
    throw err;
  }
}

/* ---------------------------------------------
   STOP
---------------------------------------------- */

export function stopWebcamEmotionSource(): void {
  console.log("[WebcamEmotion] Stopping");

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
