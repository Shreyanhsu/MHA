import { useEffect, useRef } from "react";
import { initHuman, detectEmotion } from "@/services/humanEmotion";
import { emotionAdapter } from "@/services/emotionAdapter";

const DETECTION_INTERVAL_MS = 5_000;
const VIDEO_WIDTH = 640;
const VIDEO_HEIGHT = 480;

interface UseWebcamEmotionOptions {
  enabled: boolean;
  assessmentId: string | null;
}

export function useWebcamEmotion({ enabled, assessmentId }: UseWebcamEmotionOptions): void {
  const streamRef = useRef<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const intervalRef = useRef<number | null>(null);
  const startedRef = useRef(false);

  useEffect(() => {
    if (!enabled || !assessmentId || startedRef.current) return;

    let cancelled = false;

    async function start() {
      console.log("[useWebcamEmotion] Starting...");

      try {
        // 1. Init Human (loads models + warmup — idempotent)
        await initHuman();
        if (cancelled) return;

        // 2. Create hidden video element
        const video = document.createElement("video");
        video.autoplay = true;
        video.muted = true;
        video.playsInline = true;
        video.width = VIDEO_WIDTH;
        video.height = VIDEO_HEIGHT;
        video.style.cssText = "position:fixed;top:-9999px;left:-9999px;width:1px;height:1px;";
        document.body.appendChild(video);
        videoRef.current = video;

        // 3. Request camera
        console.log("[useWebcamEmotion] Requesting camera...");
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user", width: VIDEO_WIDTH, height: VIDEO_HEIGHT },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        video.srcObject = stream;

        await new Promise<void>((resolve, reject) => {
          video.onloadedmetadata = () => resolve();
          video.onerror = (e) => reject(new Error(`Video error: ${e}`));
        });

        await video.play();
        console.log("[useWebcamEmotion] ✅ Camera ready —", video.videoWidth, "x", video.videoHeight);

        startedRef.current = true;

        // 4. Detection loop every 5s
        intervalRef.current = window.setInterval(async () => {
          if (!videoRef.current) return;

          const result = await detectEmotion(videoRef.current);
          if (!result) {
            console.log("[useWebcamEmotion] No face / emotion detected");
            return;
          }

          console.log("[useWebcamEmotion] Detected:", result.emotion, result.confidence);
          emotionAdapter.pushSignal({
            label: result.emotion as any,
            confidence: result.confidence,
          });
        }, DETECTION_INTERVAL_MS);

        console.log("[useWebcamEmotion] Detection interval started");
      } catch (err) {
        if (!cancelled) {
          console.warn("[useWebcamEmotion] Failed (non-blocking):", err);
        }
        cleanup();
      }
    }

    function cleanup() {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      if (videoRef.current) {
        videoRef.current.srcObject = null;
        videoRef.current.remove();
        videoRef.current = null;
      }
      startedRef.current = false;
      console.log("[useWebcamEmotion] Cleaned up");
    }

    start();

    return () => {
      cancelled = true;
      cleanup();
    };
  }, [enabled, assessmentId]);
}
