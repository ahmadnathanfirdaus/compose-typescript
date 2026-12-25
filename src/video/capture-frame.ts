import { openVideoFile, VideoFileError, waitFor } from "./open-video.ts";
import type { PlayerState } from "./player-state.ts";

export interface CaptureFrameOptions {
  /** The longest side, in px. Default: 1280 */
  maxSide?: number;
  /** Default: "image/jpeg" */
  type?: "image/jpeg" | "image/webp" | "image/png";
  /** 0..1. Default: 0.85 */
  quality?: number;
  /** Without extension. Default: "poster" */
  fileName?: string;
  signal?: AbortSignal;
}

/** HTMLMediaElement.HAVE_CURRENT_DATA, which test browsers lack. */
const HAVE_CURRENT_DATA = 2;
const SAMPLE_SIDE = 16;
/** Where to look for a picture that shows something, as parts of the length. Many videos start black. */
const CANDIDATES = [0.05, 0.2, 0.5, 0.8];
/** Difference between the lightest and darkest point, 0..255. Black, white, and plain colors stay below this. */
const MIN_CONTRAST = 40;

const goTo = async (video: HTMLVideoElement, seconds: number, signal?: AbortSignal): Promise<void> => {
  if (Math.abs(video.currentTime - seconds) > 0.001) {
    const arrived = waitFor(video, "seeked", signal);
    video.currentTime = seconds;
    await arrived;
  }
  if (video.readyState < HAVE_CURRENT_DATA) await waitFor(video, "loadeddata", signal);
};

const draw = (video: HTMLVideoElement, width: number, height: number): HTMLCanvasElement => {
  const canvas = Object.assign(document.createElement("canvas"), { width, height });
  canvas.getContext("2d")!.drawImage(video, 0, 0, width, height);
  return canvas;
};
const isPlain = (video: HTMLVideoElement): boolean => {
  const { data } = draw(video, SAMPLE_SIDE, SAMPLE_SIDE).getContext("2d")!.getImageData(0, 0, SAMPLE_SIDE, SAMPLE_SIDE);
  let [min, max] = [255, 0];
  for (let i = 0; i < data.length; i += 4) {
    const light = data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11;
    min = Math.min(min, light);
    max = Math.max(max, light);
  }
  return max - min < MIN_CONTRAST;
};

const pictureOf = async (video: HTMLVideoElement, o: CaptureFrameOptions): Promise<File> => {
  const { videoWidth, videoHeight } = video;
  if (!videoWidth || !videoHeight) throw new VideoFileError("unreadable");
  const scale = Math.min(1, (o.maxSide ?? 1280) / Math.max(videoWidth, videoHeight));
  const canvas = draw(video, Math.max(1, Math.round(videoWidth * scale)), Math.max(1, Math.round(videoHeight * scale)));
  const { type = "image/jpeg", quality = 0.85, fileName = "poster" } = o;
  let blob: Blob | null;
  try {
    blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
  } catch (cause) {
    throw new VideoFileError("blocked", { cause });
  }
  if (!blob) throw new VideoFileError("unreadable");
  // Browsers that cannot write WebP give a PNG instead.
  return new File([blob], `${fileName}.${blob.type.split("/")[1].replace("jpeg", "jpg")}`, { type: blob.type });
};

const fromFile = async (file: Blob, atMs: number | undefined, o: CaptureFrameOptions): Promise<File> => {
  const { video, durationMs, close } = await openVideoFile(file, o.signal);
  try {
    const seconds = (durationMs ?? 0) / 1000;
    if (atMs !== undefined) {
      // Exactly at the end there is no picture anymore.
      await goTo(video, Math.min(atMs / 1000, Math.max(0, seconds - 0.05)), o.signal);
      return await pictureOf(video, o);
    }
    for (const part of CANDIDATES) {
      await goTo(video, seconds * part, o.signal);
      if (!isPlain(video)) break;
    }
    return await pictureOf(video, o);
  } finally {
    close();
  }
};

/** The picture on screen now, or the one at `atMs`; the player then goes back to where it was. */
const fromPlayer = async (player: PlayerState, atMs: number | undefined, o: CaptureFrameOptions): Promise<File> => {
  const video = player.element;
  if (!video) throw new VideoFileError("unreadable");
  if (atMs === undefined) return pictureOf(video, o);
  const [before, wasPlaying] = [video.currentTime, player.isPlaying];
  player.pause();
  try {
    await goTo(video, atMs / 1000, o.signal);
    return await pictureOf(video, o);
  } finally {
    video.currentTime = before;
    if (wasPlaying) void player.play();
  }
};

/**
 * A picture from a video, for its poster. Without `atMs`, a file gives one from near the start that is not just black,
 * and a player gives what it shows now. Rejects with VideoFileError when that is not possible in this browser.
 */
export const captureFrame = (source: Blob | PlayerState, atMs?: number, options: CaptureFrameOptions = {}): Promise<File> =>
  (source instanceof Blob ? fromFile(source, atMs, options) : fromPlayer(source, atMs, options));
