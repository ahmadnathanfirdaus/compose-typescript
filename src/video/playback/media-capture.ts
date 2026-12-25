/** Something that turns a live stream into a file. */
export interface MediaCapture {
  pause(): void;
  resume(): void;
  /** Ends it and gives the file. */
  stop(): Promise<Blob>;
  /** Ends it without a file. */
  cancel(): void;
}

export interface CaptureOptions {
  type: string;
  audioBitsPerSecond?: number;
  videoBitsPerSecond?: number;
  /** The device went away, so there is nothing more to record. */
  onEnded: () => void;
}

export const captureWithRecorder = (stream: MediaStream, { type, onEnded, ...bits }: CaptureOptions): MediaCapture => {
  const recorder = new MediaRecorder(stream, { mimeType: type, ...bits });
  const parts: Blob[] = [];
  let isEnding = false;
  recorder.addEventListener("dataavailable", ({ data }) => {
    if (data.size) parts.push(data);
  });
  const stopped = new Promise<void>((resolve) => recorder.addEventListener("stop", () => {
    resolve();
    if (!isEnding) onEnded();
  }, { once: true }));
  recorder.start();

  const end = () => {
    isEnding = true;
    // It stops by itself when every track has ended.
    if (recorder.state !== "inactive") recorder.stop();
  };
  return {
    pause: () => {
      if (recorder.state === "recording") recorder.pause();
    },
    resume: () => {
      if (recorder.state === "paused") recorder.resume();
    },
    stop: async () => {
      end();
      await stopped;
      return new Blob(parts, { type: recorder.mimeType || type });
    },
    cancel: end,
  };
};
