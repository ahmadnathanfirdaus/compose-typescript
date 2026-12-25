import type { PlaybackErrorKind } from "./playback/playback-error.ts";

export interface VideoSource {
  src: string;
  /** e.g. "video/mp4". Lets the browser skip what it cannot play without loading it. */
  type?: string;
}
export const HLS_TYPE = "application/vnd.apple.mpegurl";
export const isHls = ({ src, type }: VideoSource): boolean => (type ? /mpegurl/i.test(type) : /\.m3u8(?:$|[?#])/i.test(src));

/** Two lists with the same addresses are the same video, even when the array is new. */
export const sourceKey = (sources: readonly VideoSource[]): string => sources.map(({ src, type }) => `${src}|${type ?? ""}`).join("\n");

/**
 * Plays streams in browsers that cannot do it themselves. The framework brings none; this is all it takes for hls.js:
 *
 *   const playHls: StreamAdapter = async (video, src, { signal, onError }) => {
 *     const { default: Hls } = await import("hls.js");
 *     if (signal.aborted) return;
 *     if (!Hls.isSupported()) return onError("unsupported");
 *     const hls = new Hls();
 *     signal.addEventListener("abort", () => hls.destroy());
 *     hls.on(Hls.Events.ERROR, (_, e) => {
 *       if (e.fatal) onError(e.type === Hls.ErrorTypes.NETWORK_ERROR ? "network" : "decode", e.error);
 *     });
 *     hls.loadSource(src);
 *     hls.attachMedia(video);
 *   };
 *   VideoPlayer({ src: "/film.m3u8", streamAdapter: playHls, contentDescription: "Film" });
 *
 * It is only called for HLS, and only where the browser needs it. A retry calls it again.
 */
export type StreamAdapter = (video: HTMLVideoElement, src: string, context: {
  /** Aborted when the video changes or leaves the page. Release everything then. */
  signal: AbortSignal;
  onError: (kind: PlaybackErrorKind, cause?: unknown) => void;
}) => void | Promise<void>;
