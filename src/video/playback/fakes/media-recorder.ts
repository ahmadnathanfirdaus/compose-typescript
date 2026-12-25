import { replaceInBrowser } from "../../../permissions/replace-browser.ts";

export interface FakeRecorderOptions {
  /** What this browser can record. Default: MP4, as in Safari and newer Chrome. */
  types?: string[];
  /** What ends up in the file. Default: the word "recording". */
  content?: BlobPart;
}
export interface FakeRecorder {
  /** Every recorder the page made, in order. */
  readonly recorders: { state: "inactive" | "recording" | "paused"; mimeType: string }[];
}

/** Recording without a camera or microphone. Use it together with createFakeMediaDevices(). `types: []` is a browser that cannot record. */
export const createFakeRecorder = ({ types = ["audio/mp4", "video/mp4"], content = "recording" }: FakeRecorderOptions = {}): FakeRecorder => {
  const recorders: FakeMediaRecorder[] = [];
  class FakeMediaRecorder extends EventTarget {
    static isTypeSupported = (type: string) => types.some((t) => t === type || t === type.split(";")[0]);
    state: "inactive" | "recording" | "paused" = "inactive";
    readonly mimeType: string;

    constructor(stream: MediaStream, options: { mimeType?: string } = {}) {
      super();
      this.mimeType = options.mimeType ?? types[0] ?? "";
      recorders.push(this);
      const tracks = stream.getTracks();
      for (const track of tracks) {
        track.addEventListener("ended", () => tracks.every((t) => t.readyState === "ended") && this.stop());
      }
    }
    start() { this.state = "recording"; }
    pause() { this.state = "paused"; }
    resume() { this.state = "recording"; }
    stop() {
      if (this.state === "inactive") return;
      this.state = "inactive";
      queueMicrotask(() => {
        this.dispatchEvent(Object.assign(new Event("dataavailable"), { data: new Blob([content], { type: this.mimeType }) }));
        this.dispatchEvent(new Event("stop"));
      });
    }
  }
  replaceInBrowser(globalThis, "MediaRecorder", FakeMediaRecorder);
  // Picture and sound are put together in a new stream. The one of test browsers is not complete.
  replaceInBrowser(globalThis, "MediaStream", class extends EventTarget {
    constructor(private readonly tracks: MediaStreamTrack[] = []) { super(); }
    getTracks() { return this.tracks; }
    getVideoTracks() { return this.tracks.filter((t) => t.kind === "video"); }
    getAudioTracks() { return this.tracks.filter((t) => t.kind === "audio"); }
  });
  return { recorders };
};
