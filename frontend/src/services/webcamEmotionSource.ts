import { emotionAdapter } from "@/services/emotionAdapter";
import * as vision from "@mediapipe/tasks-vision";

let videoEl: HTMLVideoElement | null = null;
let stream: MediaStream | null = null;
let detector: vision.FaceDetector | null = null;
let running = false;

const FRAME_INTERVAL = 10;
let frameCount = 0;

async function initDetector() {
  if (detector) return;

  const fileset = await vision.FilesetResolver.forVisionTasks(
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm"
  );

  detector = await vision.FaceDetector.createFromOptions(fileset, {
    baseOptions: {
      modelAssetPath:
        "https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/latest/blaze_face_short_range.tflite",
    },
    runningMode: "VIDEO",
  });
}

export async function startWebcamEmotionSource() {
  if (running) return;
  running = true;

  await initDetector();

  stream = await navigator.mediaDevices.getUserMedia({
    video: true,
    audio: false,
  });

  videoEl = document.createElement("video");
  videoEl.srcObject = stream;
  videoEl.autoplay = true;
  videoEl.playsInline = true;

  await videoEl.play();
  requestAnimationFrame(processFrame);
}

export function stopWebcamEmotionSource() {
  running = false;

  if (stream) {
    stream.getTracks().forEach((t) => t.stop());
    stream = null;
  }

  videoEl = null;
}

async function processFrame() {
  if (!running || !videoEl || !detector) return;

  frameCount++;

  if (frameCount % FRAME_INTERVAL === 0) {
    const result = detector.detectForVideo(videoEl, performance.now());

    if (result.detections.length > 0) {
      emitEmotion("focused", 0.75);
    } else {
      emitEmotion("neutral", 0.3);
    }
  }

  requestAnimationFrame(processFrame);
}

function emitEmotion(label: string, confidence: number) {
  emotionAdapter.pushSignal({
    label,
    confidence,
  });
}
