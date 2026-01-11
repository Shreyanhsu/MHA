import { api } from "@/lib/api";

// ------------------------------------
// TYPES
// ------------------------------------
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

// ------------------------------------
// CONFIG (LOCKED)
// ------------------------------------
const BATCH_INTERVAL_MS = 15_000;
const MAX_BATCH_SIZE = 5;
const MAX_RETRIES = 3;

const IS_DEV = import.meta.env.DEV;

// ------------------------------------
// INTERNAL STATE (SINGLETON)
// ------------------------------------
let activeAssessmentId: string | null = null;
let isRunning = false;
let permanentlyStopped = false;

let snapshotBuffer: any[] = [];
let batchTimer: number | null = null;
let retryCount = 0;

// ------------------------------------
// UTIL
// ------------------------------------
function log(...args: any[]) {
  if (IS_DEV) console.log("[EmotionAdapter]", ...args);
}

function resetBuffers() {
  snapshotBuffer = [];
  retryCount = 0;
}

// ------------------------------------
// CORE ADAPTER
// ------------------------------------
export const emotionAdapter = {
  // ----------------------------------
  // START
  // ----------------------------------
  start(assessmentId: string) {
    if (isRunning || permanentlyStopped) {
      log("Start ignored");
      return;
    }

    activeAssessmentId = assessmentId;
    isRunning = true;
    resetBuffers();

    log("Started for assessment", assessmentId);

    batchTimer = window.setInterval(flushBatch, BATCH_INTERVAL_MS);
  },

  // ----------------------------------
  // STOP
  // permanent = true → FINAL STOP (submit)
  // ----------------------------------
  stop(permanent = false) {
    if (!isRunning && !permanent) return;

    log(permanent ? "Hard stop" : "Stopping");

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

    flushBatch(); // best-effort
  },

  // ----------------------------------
  // PUSH SIGNAL
  // ----------------------------------
  pushSignal(signal: EmotionSignal) {
    if (!isRunning || !activeAssessmentId || permanentlyStopped) return;

    snapshotBuffer.push({
      emotion: signal.label,
      confidence: signal.confidence,
      timestamp: new Date().toISOString(),
    });

    if (snapshotBuffer.length >= MAX_BATCH_SIZE) {
      flushBatch();
    }
  },
};

// ------------------------------------
// NETWORK
// ------------------------------------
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
    await api.post("/emotion/snapshots", payload);
    retryCount = 0;
    log("Batch sent", payload.snapshots.length);
  } catch (err) {
    retryCount += 1;
    log("Batch failed", retryCount);

    snapshotBuffer.unshift(...payload.snapshots);

    if (retryCount >= MAX_RETRIES) {
      log("Dropping batch");
      resetBuffers();
    }
  }
}

// ------------------------------------
// VISIBILITY HANDLING (SAFE)
// ------------------------------------
document.addEventListener("visibilitychange", () => {
  if (!activeAssessmentId || permanentlyStopped) return;

  if (document.hidden) {
    log("Tab hidden → pause");
    emotionAdapter.stop(false);
  } else {
    log("Tab visible → resume");
    emotionAdapter.start(activeAssessmentId);
  }
});

// DEV ONLY
if (IS_DEV) {
  (window as any).emotionAdapter = emotionAdapter;
}
