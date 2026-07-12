import { test, expect } from "../fixtures";
import { runConcurrentWave } from "./helpers/runConcurrentWave";
import {
  buildThresholdReport,
  writeCapacityThresholdReport,
} from "./helpers/thresholdReport";
import { attachJsonArtifact } from "../utils/artifacts";
import type { ConcurrentWaveResult } from "./helpers/runConcurrentWave";

function envInt(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const n = Number.parseInt(raw, 10);
  return Number.isFinite(n) ? n : fallback;
}

function envBool(name: string, fallback: boolean): boolean {
  const raw = process.env[name];
  if (raw === undefined || raw === "") return fallback;
  return ["1", "true", "yes", "on"].includes(raw.toLowerCase());
}

/**
 * Adaptive concurrency / capacity probe — ONE reusable test.
 *
 * Capacity mode (default for this run): ignore latency; stop only on hard
 * failures or CONCURRENCY_MAX.
 */
test.describe("Signup — adaptive concurrency threshold", () => {
  test.describe.configure({ mode: "serial" });

  test.skip(
    ({ browserName }) => browserName !== "chromium",
    "Adaptive concurrency runs on Chromium only"
  );

  test("signup.adaptive — ramp concurrency until first degradation", async ({
    browser,
    env,
  }, testInfo) => {
    const start = envInt("CONCURRENCY_START", 10);
    const step = envInt("CONCURRENCY_STEP", 5);
    const max = envInt("CONCURRENCY_MAX", 30);
    // 0 or DISABLE_AVG_DURATION_STOP=true → do not stop on latency
    const disableAvgStop = envBool("DISABLE_AVG_DURATION_STOP", true);
    const avgThreshold = disableAvgStop
      ? 0
      : envInt("AVG_SIGNUP_DURATION_MS", 12_000);

    test.setTimeout(Math.max(env.testTimeoutMs * 30, 60 * 60_000));

    const waves: ConcurrentWaveResult[] = [];
    let concurrency = start;

    // eslint-disable-next-line no-console
    console.log(
      `[adaptive] start=${start} step=${step} max=${max} avgStop=${disableAvgStop ? "disabled" : avgThreshold} baseUrl=${env.baseUrl}`
    );

    while (concurrency <= max) {
      // eslint-disable-next-line no-console
      console.log(`[adaptive] === wave concurrency=${concurrency} ===`);

      const wave = await runConcurrentWave({
        browser,
        baseUrl: env.baseUrl,
        concurrency,
        avgDurationThresholdMs: avgThreshold,
        testInfo,
      });

      waves.push(wave);

      // eslint-disable-next-line no-console
      console.log(
        `[adaptive] concurrency=${concurrency} success=${wave.successful}/${concurrency} avgMs=${wave.averageDurationMs} p95=${wave.p95DurationMs} stop=${wave.stopReason ?? "none"}`
      );

      if (wave.stopReason) {
        break;
      }

      concurrency += step;
    }

    const report = buildThresholdReport({
      environment: env.name,
      baseUrl: env.baseUrl,
      apiUrl: env.apiUrl,
      startConcurrency: start,
      step,
      maxConcurrency: max,
      avgDurationThresholdMs: avgThreshold,
      waves,
    });

    const paths = writeCapacityThresholdReport(report);
    await attachJsonArtifact(testInfo, "Capacity_Threshold_Report", report);
    testInfo.annotations.push({
      type: "capacity-report",
      description: `${paths.mdPath} | ${paths.jsonPath}`,
    });

    // eslint-disable-next-line no-console
    console.log(
      `[adaptive] maxSuccess=${report.maximumSuccessfulConcurrency} firstFail=${report.firstFailingConcurrency} stop=${report.stopReason} cause=${report.likelyCause}`
    );
    // eslint-disable-next-line no-console
    console.log(`[adaptive] reports: Capacity_Threshold_Report.md / .json`);

    expect(waves.length, "At least one concurrency wave must run").toBeGreaterThan(
      0
    );

    const hardFailure =
      report.stopReason &&
      report.stopReason !== "MAX_CONCURRENCY_REACHED" &&
      !report.stopReason.startsWith("AVERAGE_DURATION") &&
      (report.failedRequestIds.length > 0 ||
        (report.waves.find((w) => w.concurrency === report.firstFailingConcurrency)
          ?.failed ?? 0) > 0);

    if (hardFailure) {
      expect(
        report.failedRequestIds,
        `Hard failure at N=${report.firstFailingConcurrency}: ${report.stopReason}. Failed RIDs: ${report.failedRequestIds.join(", ")}`
      ).toHaveLength(0);
    }
  });
});
