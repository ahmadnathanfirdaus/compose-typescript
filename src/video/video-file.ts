import { checkFile, type FileLimits, type FileProblem } from "../files/file-checks.ts";
import { openVideoFile, VideoFileError } from "./open-video.ts";

export interface VideoInfo {
  sizeBytes: number;
  type: string;
  /** null when this browser cannot read the file. It may still play elsewhere. */
  durationMs: number | null;
  width: number | null;
  height: number | null;
  /** Whether this browser can show it. Films from an iPhone (HEVC) do not play everywhere, for example. */
  canPlay: boolean;
}

/** Reads the start of a video, without loading all of it. Only rejects when cancelled. */
export const readVideoInfo = async (file: File, { signal }: { signal?: AbortSignal } = {}): Promise<VideoInfo> => {
  const base = { sizeBytes: file.size, type: file.type };
  try {
    const opened = await openVideoFile(file, signal);
    const { videoWidth, videoHeight } = opened.video;
    const info = { ...base, durationMs: opened.durationMs, width: videoWidth || null, height: videoHeight || null, canPlay: videoWidth > 0 };
    opened.close();
    return info;
  } catch (e) {
    if (!(e instanceof VideoFileError)) throw e;
    return { ...base, durationMs: null, width: null, height: null, canPlay: false };
  }
};

export interface VideoLimits extends FileLimits {
  maxDurationMs?: number;
  minDurationMs?: number;
  /** Refuse what this browser cannot play. Default: false, because the server or another browser may well be able to. */
  mustPlayHere?: boolean;
}
export type VideoProblem = FileProblem | "too-long" | "too-short" | "unplayable";
export interface VideoCheck {
  /** null when the file is fine. */
  problem: VideoProblem | null;
  /** For the hints of the upload. null when the type or size was wrong already. */
  info: VideoInfo | null;
}

/**
 * Checks a video before uploading: type and size first, because those cost nothing. A length that this browser cannot
 * read passes, unless mustPlayHere is set, so the server has to check it as well.
 */
export const checkVideo = async (file: File, limits: VideoLimits = {}, options: { signal?: AbortSignal } = {}): Promise<VideoCheck> => {
  const problem = checkFile(file, { accept: "video/*", ...limits });
  if (problem) return { problem, info: null };
  const info = await readVideoInfo(file, options);
  const { durationMs } = info;
  if (limits.mustPlayHere && !info.canPlay) return { problem: "unplayable", info };
  if (durationMs !== null && durationMs > (limits.maxDurationMs ?? Infinity)) return { problem: "too-long", info };
  if (durationMs !== null && durationMs < (limits.minDurationMs ?? 0)) return { problem: "too-short", info };
  return { problem: null, info };
};
