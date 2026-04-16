/**
 * Downloads the correct face-api.js model files from the official repository.
 * Run this script to fix corrupted model shard files.
 *
 * Usage: node scripts/download-face-api-models.js
 */

const https = require("https");
const fs = require("fs");
const path = require("path");

const MODEL_DIR = path.join(__dirname, "..", "public", "models", "emotion");

const BASE_URL =
  "https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights";

const FILES = [
  "ssd_mobilenetv1_model-weights_manifest.json",
  "ssd_mobilenetv1_model-shard1",
  "ssd_mobilenetv1_model-shard2",
  "face_expression_model-weights_manifest.json",
  "face_expression_model-shard1",
];

function download(url, dest) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    https
      .get(url, (res) => {
        if (res.statusCode === 301 || res.statusCode === 302) {
          // Follow redirect
          return download(res.headers.location, dest).then(resolve, reject);
        }
        if (res.statusCode !== 200) {
          reject(new Error(`HTTP ${res.statusCode} for ${url}`));
          return;
        }
        res.pipe(file);
        file.on("finish", () => {
          file.close();
          resolve();
        });
      })
      .on("error", (err) => {
        fs.unlink(dest, () => {});
        reject(err);
      });
  });
}

async function main() {
  if (!fs.existsSync(MODEL_DIR)) {
    fs.mkdirSync(MODEL_DIR, { recursive: true });
  }

  console.log("Downloading face-api.js models to", MODEL_DIR);

  for (const file of FILES) {
    const url = `${BASE_URL}/${file}`;
    const dest = path.join(MODEL_DIR, file);
    process.stdout.write(`  ${file} ... `);
    try {
      await download(url, dest);
      const size = fs.statSync(dest).size;
      console.log(`OK (${(size / 1024).toFixed(1)} KB)`);
    } catch (err) {
      console.log(`FAILED: ${err.message}`);
    }
  }

  console.log("\nDone. Models are ready in public/models/emotion/");
}

main();
