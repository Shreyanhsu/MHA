import Human from "@vladmandic/human";
import type { Config } from "@vladmandic/human";

/* ---------------------------------------------
   CONFIG
   Only face detection + emotion model enabled.
   All other modules disabled to minimise cost.
---------------------------------------------- */

const HUMAN_CONFIG: Partial<Config> = {
  backend: "webgl",
  debug: false,
  modelBasePath: "/models/human/",
  filter: { enabled: false },
  face: {
    enabled: true,
    detector: {
      enabled: true,
      modelPath: "blazeface.json",
      maxDetected: 1,
      minConfidence: 0.5,
      skipFrames: 10,
    },
    mesh: { enabled: false },
    attention: { enabled: false },
    iris: { enabled: false },
    description: { enabled: false },
    emotion: {
      enabled: true,
      modelPath: "emotion.json",
      minConfidence: 0.1,
    },
    antispoof: { enabled: false },
    liveness: { enabled: false },
  },
  body: { enabled: false },
  hand: { enabled: false },
  object: { enabled: false },
  gesture: { enabled: false },
};

/* ---------------------------------------------
   SINGLETON
---------------------------------------------- */

let humanInstance: InstanceType<typeof Human> | null = null;
let initialized = false;
let initFailed = false;

export interface EmotionResult {
  emotion: string;
  confidence: number;
}

/* ---------------------------------------------
   INIT (load + warmup once)
---------------------------------------------- */

export async function initHuman(): Promise<void> {
  if (initialized) return;
  if (initFailed) throw new Error("[HumanEmotion] Previously failed — skipping retry");

  console.log("[HumanEmotion] Initialising Human library...");

  try {
    humanInstance = new Human(HUMAN_CONFIG as Config);

    await humanInstance.load();
    console.log("[HumanEmotion] Models loaded");

    await humanInstance.warmup();
    console.log("[HumanEmotion] Warmup complete");

    initialized = true;
    console.log("[HumanEmotion] ✅ Ready");
  } catch (err) {
    initFailed = true;
    humanInstance = null;
    console.error("[HumanEmotion] ❌ Init failed:", err);
    throw err;
  }
}

/* ---------------------------------------------
   DETECT
---------------------------------------------- */

export async function detectEmotion(
  video: HTMLVideoElement
): Promise<EmotionResult | null> {
  if (!humanInstance || !initialized) return null;
  if (video.readyState < 2) return null;

  try {
    const result = await humanInstance.detect(video);

    const face = result.face?.[0];
    if (!face?.emotion?.length) return null;

    const top = [...face.emotion].sort((a, b) => b.score - a.score)[0];

    return {
      emotion: top.emotion,
      confidence: Number(top.score.toFixed(3)),
    };
  } catch (err) {
    console.warn("[HumanEmotion] Detection error:", err);
    return null;
  }
}

/* ---------------------------------------------
   TEARDOWN
---------------------------------------------- */

export function disposeHuman(): void {
  if (humanInstance) {
    try {
      humanInstance.tf?.disposeVariables?.();
    } catch {
      // best-effort dispose
    }
    humanInstance = null;
  }
  initialized = false;
  initFailed = false;
  console.log("[HumanEmotion] Disposed");
}
