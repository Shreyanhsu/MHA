import { api } from "@/lib/api";

export type EmotionLabel =
  | "happy"
  | "sad"
  | "angry"
  | "fear"
  | "disgust"
  | "surprise"
  | "neutral"
  | "focused"
  | "confused"
  | "frustrated"
  | "anxious";

export interface EmotionSignal {
  label: EmotionLabel;
  confidence: number;
}

const BATCH_INTERVAL_MS = 15_000;
const MAX_BATCH_SIZE = 5;
const MAX_RETRIES = 3;
const IS_DEV = import.meta.env.DEV;

let activeAssessmentId: string | null = null;
let isRunning = false;
let permanentlyStopped = false;

let snapshotBuffer: any[] = [];
let batchTimer: number | null = null;
let retryCount = 0;

function log(...args: any[]) {
  if (IS_DEV) console.log("[EmotionAdapter]", ...args);
}

function resetBuffers() {
  snapshotBuffer = [];
  retryCount = 0;
}

export const emotionAdapter = {
  start(assessmentId: string) {
    if (isRunning || permanentlyStopped) return;

    activeAssessmentId = assessmentId;
    isRunning = true;
    resetBuffers();

    log("Started for assessment", assessmentId);
    batchTimer = window.setInterval(flushBatch, BATCH_INTERVAL_MS);
  },

  stop(permanent = false) {
    if (!isRunning && !permanent) return;

    if (batchTimer) {
      clearInterval(batchTimer);
      batchTimer = null;
    }

    isRunning = false;

    if (permanent) {
      permanentlyStopped = true;
      activeAssessmentId = null;
      resetBuffers();
      return;
    }

    flushBatch();
  },

  pushSignal(signal: EmotionSignal) {
    if (!isRunning || !activeAssessmentId || permanentlyStopped) {
      log("Signal rejected - isRunning:", isRunning, "hasAssessment:", !!activeAssessmentId, "stopped:", permanentlyStopped);
      return;
    }

    snapshotBuffer.push({
      emotion: signal.label,
      confidence: signal.confidence,
      timestamp: new Date().toISOString(),
    });

    log("Signal pushed - buffer size:", snapshotBuffer.length, "emotion:", signal.label);

    if (snapshotBuffer.length >= MAX_BATCH_SIZE) {
      log("Buffer full, triggering flush");
      flushBatch();
    }
  },
};

async function flushBatch() {
  if (
    !activeAssessmentId ||
    snapshotBuffer.length === 0 ||
    !isRunning ||
    permanentlyStopped
  ) {
    return;
  }

  const payload = {
    assessment_id: activeAssessmentId,
    snapshots: snapshotBuffer.splice(0, MAX_BATCH_SIZE),
  };

  try {
    log("Sending batch to API - snapshots:", payload.snapshots.length, "assessment:", payload.assessment_id);
    await api.post("/emotion/snapshots", payload);
    retryCount = 0;
    log("✅ Batch sent successfully - snapshots:", payload.snapshots.length);
  } catch (err: any) {
    retryCount += 1;

    if (err?.response?.status === 403) {
      console.error(
        "[EmotionAdapter] ❌ AUTH FAILURE (403) — stopping emotion pipeline"
      );
      permanentlyStopped = true;
      resetBuffers();
      return;
    }

    console.error("[EmotionAdapter] ❌ Batch failed (attempt", retryCount, "):", err.message);
    snapshotBuffer.unshift(...payload.snapshots);

    if (retryCount >= MAX_RETRIES) {
      log("⚠️ Dropping batch after", MAX_RETRIES, "retries");
      resetBuffers();
    }
  }
}

document.addEventListener("visibilitychange", () => {
  if (!activeAssessmentId || permanentlyStopped) return;

  if (document.hidden) {
    emotionAdapter.stop(false);
  } else {
    emotionAdapter.start(activeAssessmentId);
  }
});

if (IS_DEV) {
  (window as any).emotionAdapter = emotionAdapter;
}
