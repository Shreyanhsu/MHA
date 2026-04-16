import * as faceapi from "@vladmandic/face-api";

export async function detectEmotion(video: HTMLVideoElement) {
  if (video.readyState < 2) return null;

  const result = await faceapi
    .detectSingleFace(video, new faceapi.TinyFaceDetectorOptions())
    .withFaceExpressions();

  if (!result) return null;

  return result.expressions;
}
