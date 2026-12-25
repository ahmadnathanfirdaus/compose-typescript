export type VideoFileErrorKind = "unreadable" | "timeout" | "blocked";
const MESSAGES: Record<VideoFileErrorKind, string> = {
  unreadable: "This browser cannot read the video.",
  timeout: "The video took too long to load.",
  blocked: "Pictures cannot be taken from a video on another domain. Set crossOrigin, and allow it on the server.",
};
export class VideoFileError extends Error {
  constructor(readonly kind: VideoFileErrorKind, options?: ErrorOptions) {
    super(MESSAGES[kind], options);
    this.name = "VideoFileError";
  }
}

const TIMEOUT_MILLIS = 15_000;
/** Far past the end of any video. Browsers then look for the real end. */
const FAR_AWAY_SECONDS = 1e7;

/** Waits for one event, and gives up on an error, after a while, or when cancelled. */
export const waitFor = (video: HTMLVideoElement, type: string, signal?: AbortSignal): Promise<void> => new Promise((resolve, reject) => {
  const listening = new AbortController();
  const end = (finish: () => void) => {
    clearTimeout(timer);
    listening.abort();
    finish();
  };
  const options = { signal: listening.signal };
  const timer = setTimeout(() => end(() => reject(new VideoFileError("timeout"))), TIMEOUT_MILLIS);
  video.addEventListener(type, () => end(resolve), options);
  video.addEventListener("error", () => end(() => reject(new VideoFileError("unreadable", { cause: video.error }))), options);
  signal?.addEventListener("abort", () => end(() => reject(signal.reason)), options);
});

export interface OpenVideo {
  video: HTMLVideoElement;
  durationMs: number | null;
  close(): void;
}

/** Opens a file in an element that is not on the page. Always close it. */
export const openVideoFile = async (file: Blob, signal?: AbortSignal): Promise<OpenVideo> => {
  signal?.throwIfAborted();
  const video = document.createElement("video");
  const url = URL.createObjectURL(file);
  const close = () => {
    video.removeAttribute("src");
    video.load(); // lets go of the file
    URL.revokeObjectURL(url);
  };
  try {
    // Without these two, iPhones do not load anything before a tap.
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    const loaded = waitFor(video, "loadedmetadata", signal);
    video.src = url;
    video.load();
    await loaded;
    if (video.duration === Infinity) {
      // A recording that does not say how long it is.
      const found = waitFor(video, "durationchange", signal);
      video.currentTime = FAR_AWAY_SECONDS;
      await found.catch(() => signal?.throwIfAborted());
    }
    return { video, durationMs: Number.isFinite(video.duration) ? Math.round(video.duration * 1000) : null, close };
  } catch (e) {
    close();
    throw e;
  }
};
