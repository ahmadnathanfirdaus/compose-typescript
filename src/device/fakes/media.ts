import { refusal, type FakePermissions } from "../../permissions/testing.ts";
import { replaceInBrowser } from "../../permissions/replace-browser.ts";

export interface FakeCamera {
  label: string;
  facing?: "front" | "back";
  torch?: boolean;
  zoom?: { min: number; max: number; step: number };
}
export interface FakeMediaOptions {
  /** Without this, everything is allowed. */
  permissions?: FakePermissions;
  /** Default: one front and one back camera. */
  cameras?: FakeCamera[];
  /** Names. Default: one microphone. */
  microphones?: string[];
  /** false = like a phone, which cannot record its screen. */
  screen?: boolean;
  /** Size of the pictures. Default: 1280 x 720 */
  resolution?: { width: number; height: number };
}
export interface FakeMediaDevices {
  /** What is running now, as "video:Front camera" and so on. A test that ends with this empty left no light on. */
  readonly running: string[];
  /** Everything asked from getUserMedia(), in order. */
  readonly requests: MediaStreamConstraints[];
  /** As if another app is using the camera or microphone. */
  setBusy(busy: boolean): void;
  /** 0..1, what microphones hear. */
  setLoudness(amplitude: number): void;
  /** Takes the device with this name away, or stops the screen recording with "Screen". */
  unplug(label: string): void;
  plugIn(camera: FakeCamera): void;
}

class FakeTrack extends EventTarget {
  enabled = true;
  readyState: "live" | "ended" = "live";
  private settings: Record<string, unknown>;

  constructor(
    readonly kind: "video" | "audio", readonly label: string, settings: Record<string, unknown>,
    private readonly capabilities: Record<string, unknown>, private readonly running: Set<FakeTrack>,
  ) {
    super();
    this.settings = settings;
    running.add(this);
  }
  stop() {
    this.readyState = "ended";
    this.running.delete(this);
  }
  end() {
    if (this.readyState === "ended") return;
    this.stop();
    this.dispatchEvent(new Event("ended"));
  }
  clone() { return new FakeTrack(this.kind, this.label, { ...this.settings }, this.capabilities, this.running); }
  getSettings() { return this.settings; }
  getCapabilities() { return this.capabilities; }
  async applyConstraints({ advanced = [], ...rest }: MediaTrackConstraints) {
    const wanted = Object.entries(rest).map(([name, value]) => [name, (value as { ideal?: unknown }).ideal ?? value]);
    this.settings = Object.assign({ ...this.settings }, Object.fromEntries(wanted), ...advanced);
  }
}
class FakeStream extends EventTarget {
  constructor(private readonly tracks: FakeTrack[]) { super(); }
  get active() { return this.tracks.some((t) => t.readyState === "live"); }
  getTracks() { return this.tracks; }
  getVideoTracks() { return this.tracks.filter((t) => t.kind === "video"); }
  getAudioTracks() { return this.tracks.filter((t) => t.kind === "audio"); }
  clone() { return new FakeStream(this.tracks.map((t) => t.clone())); }
}

/** Lets takePhoto() work without a real picture: the file holds the words "camera picture". */
const fakePictures = ({ width, height }: { width: number; height: number }): void => {
  const streams = new WeakMap<object, unknown>();
  const video = HTMLVideoElement.prototype;
  const define = (name: string, get: (this: object) => unknown, set?: (this: object, value: unknown) => void) => {
    replaceInBrowser(video, name, null); // remembers the original
    Object.defineProperty(video, name, { get, set, configurable: true });
  };
  define("srcObject", function () { return streams.get(this) ?? null; }, function (value) { streams.set(this, value); });
  define("videoWidth", function () { return streams.get(this) ? width : 0; });
  define("videoHeight", function () { return streams.get(this) ? height : 0; });
  define("readyState", function () { return streams.get(this) ? 4 : 0; });
  replaceInBrowser(video, "play", async () => {});
  replaceInBrowser(HTMLCanvasElement.prototype, "getContext", () => ({ drawImage() {}, translate() {}, scale() {} }));
  replaceInBrowser(HTMLCanvasElement.prototype, "toBlob", (done: (blob: Blob) => void, type = "image/png") =>
    done(new Blob(["camera picture"], { type })));
};

export const createFakeMediaDevices = ({
  permissions, cameras = [{ label: "Front camera", facing: "front" }, { label: "Back camera", facing: "back" }],
  microphones = ["Microphone"], screen = true, resolution = { width: 1280, height: 720 },
}: FakeMediaOptions = {}): FakeMediaDevices => {
  const running = new Set<FakeTrack>();
  const requests: MediaStreamConstraints[] = [];
  let [available, isBusy, loudness, wasAllowed] = [[...cameras], false, 0, false];

  const allow = async (name: "camera" | "microphone") => {
    if (permissions && !(await permissions.ask(name))) throw refusal();
  };
  const openCamera = (constraints: MediaTrackConstraints): FakeTrack => {
    const id = (constraints.deviceId as ConstrainDOMStringParameters | undefined)?.exact;
    const mode = (constraints.facingMode as ConstrainDOMStringParameters | undefined)?.ideal;
    const camera = id
      ? available.find((c) => c.label === id)
      : available.find((c) => c.facing === (mode === "user" ? "front" : "back")) ?? available[0];
    if (!camera) throw new DOMException("No camera", "NotFoundError");
    const { label, facing, torch, zoom } = camera;
    return new FakeTrack("video", label, {
      deviceId: label, ...resolution, ...(facing && { facingMode: facing === "front" ? "user" : "environment" }), ...(zoom && { zoom: zoom.min }),
    }, { ...(torch && { torch }), ...(zoom && { zoom }) }, running);
  };
  const openMicrophone = (constraints: MediaTrackConstraints): FakeTrack => {
    const id = (constraints.deviceId as ConstrainDOMStringParameters | undefined)?.exact;
    const label = id ? microphones.find((m) => m === id) : microphones[0];
    if (!label) throw new DOMException("No microphone", "NotFoundError");
    return new FakeTrack("audio", label, { deviceId: label }, {}, running);
  };

  const mediaDevices = Object.assign(new EventTarget(), {
    getUserMedia: async (constraints: MediaStreamConstraints) => {
      const { video, audio } = constraints;
      requests.push(constraints);
      if (video && !available.length) throw new DOMException("No camera", "NotFoundError");
      if (audio && !microphones.length) throw new DOMException("No microphone", "NotFoundError");
      if (video) await allow("camera");
      if (audio) await allow("microphone");
      if (isBusy) throw new DOMException("Busy", "NotReadableError");
      wasAllowed = true;
      return new FakeStream([
        ...(video ? [openCamera(video === true ? {} : video)] : []), ...(audio ? [openMicrophone(audio === true ? {} : audio)] : []),
      ]);
    },
    enumerateDevices: async () => [
      ...available.map((c) => ({ kind: "videoinput", deviceId: wasAllowed ? c.label : "", label: wasAllowed ? c.label : "" })),
      ...microphones.map((m) => ({ kind: "audioinput", deviceId: wasAllowed ? m : "", label: wasAllowed ? m : "" })),
    ],
    ...(screen && {
      getDisplayMedia: async ({ audio }: DisplayMediaStreamOptions) =>
        new FakeStream([new FakeTrack("video", "Screen", {}, {}, running), ...(audio ? [new FakeTrack("audio", "Screen", {}, {}, running)] : [])]),
    }),
  });

  replaceInBrowser(window, "isSecureContext", true);
  replaceInBrowser(navigator, "mediaDevices", mediaDevices);
  replaceInBrowser(globalThis, "AudioContext", class {
    resume = async () => {};
    close = async () => {};
    createMediaStreamSource = (stream: FakeStream) => ({
      connect: (analyser: { stream?: FakeStream }) => (analyser.stream = stream), disconnect() {},
    });
    createAnalyser = () => ({
      fftSize: 0, stream: undefined as FakeStream | undefined,
      getFloatTimeDomainData(samples: Float32Array) { samples.fill(this.stream?.getAudioTracks()[0]?.enabled ? loudness : 0); },
    });
  });
  fakePictures(resolution);

  const devicesChanged = () => mediaDevices.dispatchEvent(new Event("devicechange"));
  return {
    get running() { return [...running].map((t) => `${t.kind}:${t.label}`); },
    requests,
    setBusy: (busy) => void (isBusy = busy),
    setLoudness: (amplitude) => void (loudness = amplitude),
    unplug: (label) => {
      available = available.filter((c) => c.label !== label);
      for (const track of [...running]) if (track.label === label) track.end();
      devicesChanged();
    },
    plugIn: (camera) => {
      available.push(camera);
      devicesChanged();
    },
  };
};
