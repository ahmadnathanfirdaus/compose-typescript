import { afterEach, describe, expect, it, vi } from "vitest";
import { VideoFileError, captureFrame, checkVideo, formatMediaTime, readVideoInfo, rememberPlayerState, rememberVideoRecorder, type PlayerState, type VideoRecorderOptions, type VideoRecorderState } from "../src/video/index.ts";
import { VideoPlayer } from "../src/ui/video/index.ts";
import { withWebmDuration } from "../src/video/playback/webm-duration.ts";
import { parsePreviewCues } from "../src/ui/video/seek-previews.ts";
import { bestRecordingType } from "../src/video/playback/recording-types.ts";
import { createFakePlayback, createFakeRecorder } from "../src/video/testing.ts";
import { createFakeMediaDevices, createFakeWakeLock, replaceInBrowser, type FakeMediaOptions } from "../src/device/testing.ts";
import { createFakePermissions } from "../src/permissions/testing.ts";
import { cleanUp, leave, settle, show } from "./device-screen.ts";

afterEach(() => {
  cleanUp();
  vi.useRealTimers();
});
const film = (name = "film.mp4", type = "video/mp4", size = 10) => new File([new Uint8Array(size)], name, { type });

describe("formatMediaTime", () => {
  it("writes hours only when there are any", () => {
    expect([0, 65_999, 3_725_000, null, Infinity].map(formatMediaTime)).toEqual(["0:00", "1:05", "1:02:05", "-:--", "-:--"]);
  });
});

describe("preview pictures", () => {
  it("reads WebVTT with hours, settings, names of cues, and pictures without a part", () => {
    const cues = parsePreviewCues("WEBVTT\r\n\r\n1\r\n01:00:00.500 --> 01:00:05.000 align:start\r\n../a.jpg\r\n\r\nNOTE nothing\r\n", "https://x.test/thumbs/film.vtt");
    expect(cues).toEqual([{ startMs: 3_600_500, endMs: 3_605_000, src: "https://x.test/a.jpg", area: null }]);
  });
});

describe("readVideoInfo and checkVideo", () => {
  it("tell length, size, and whether it plays here", async () => {
    createFakePlayback({ infoOf: () => ({ durationMs: 12_340, width: 720, height: 1280 }) });
    expect(await readVideoInfo(film())).toEqual({ sizeBytes: 10, type: "video/mp4", durationMs: 12_340, width: 720, height: 1280, canPlay: true });
    createFakePlayback({ infoOf: () => "unplayable" });
    expect(await readVideoInfo(film("film.mov", "video/quicktime"))).toMatchObject({ durationMs: null, width: null, canPlay: false });
  });

  it("find the length of a recording that does not say it", async () => {
    createFakePlayback({ infoOf: () => ({ durationMs: Infinity }) });
    expect((await readVideoInfo(film())).durationMs).toBe(5000);
  });

  it("can be cancelled, and let go of the file", async () => {
    createFakePlayback();
    const revoke = vi.fn();
    replaceInBrowser(URL, "revokeObjectURL", revoke);
    const controller = new AbortController();
    const reading = readVideoInfo(film(), { signal: controller.signal });
    controller.abort();
    await expect(reading).rejects.toThrow(/abort/i);
    expect(revoke).toHaveBeenCalledOnce();
  });

  it("check the cheap things first", async () => {
    let opened = 0;
    createFakePlayback({ infoOf: () => { opened++; return { durationMs: 90_000 }; } });
    expect((await checkVideo(film("a.pdf", "application/pdf"))).problem).toBe("type");
    expect((await checkVideo(film(), { maxBytes: 5 })).problem).toBe("size");
    expect(opened).toBe(0);
    expect((await checkVideo(film(), { maxDurationMs: 60_000 })).problem).toBe("too-long");
    expect((await checkVideo(film(), { minDurationMs: 100_000 })).problem).toBe("too-short");
    expect(await checkVideo(film(), { maxDurationMs: 90_000 })).toMatchObject({ problem: null, info: { durationMs: 90_000 } });
    createFakePlayback({ infoOf: () => "unplayable" });
    expect((await checkVideo(film(), { maxDurationMs: 1 })).problem).toBeNull();
    expect((await checkVideo(film(), { mustPlayHere: true })).problem).toBe("unplayable");
  });
});

describe("captureFrame", () => {
  /** Remembers what was drawn. Pictures before `lightFrom` seconds are black. */
  const fakeCanvas = (lightFrom = 0) => {
    const drawn: { seconds: number; width: number; height: number }[] = [];
    replaceInBrowser(HTMLCanvasElement.prototype, "getContext", function (this: HTMLCanvasElement) {
      return {
        drawImage: (video: HTMLVideoElement, _x: number, _y: number, width: number, height: number) => drawn.push({ seconds: video.currentTime, width, height }),
        getImageData: () => {
          const data = new Uint8ClampedArray(16 * 16 * 4);
          if (drawn.at(-1)!.seconds >= lightFrom) data.fill(255, 0, 400);
          return { data };
        },
      };
    });
    replaceInBrowser(HTMLCanvasElement.prototype, "toBlob", (done: (b: Blob) => void, type: string) => done(new Blob(["x"], { type })));
    return drawn;
  };

  it("takes the asked moment, and never past the end", async () => {
    createFakePlayback({ infoOf: () => ({ durationMs: 10_000, width: 1920, height: 1080 }) });
    const drawn = fakeCanvas();
    const poster = await captureFrame(film(), 4000, { maxSide: 640 });
    expect([poster.name, poster.type]).toEqual(["poster.jpg", "image/jpeg"]);
    expect(drawn).toEqual([{ seconds: 4, width: 640, height: 360 }]);
    await captureFrame(film(), 99_000);
    expect(drawn[1]).toEqual({ seconds: 9.95, width: 1280, height: 720 });
  });

  it("skips a black beginning", async () => {
    createFakePlayback({ infoOf: () => ({ durationMs: 10_000 }) });
    const drawn = fakeCanvas(3);
    await captureFrame(film());
    expect(drawn.map((d) => d.seconds)).toEqual([0.5, 2, 5, 5]);
  });

  it("rejects with a reason", async () => {
    createFakePlayback({ infoOf: () => "unplayable" });
    await expect(captureFrame(film())).rejects.toMatchObject({ kind: "unreadable" });
    await expect(captureFrame(film())).rejects.toBeInstanceOf(VideoFileError);
  });

  it("takes what a player shows, or another moment without moving it", async () => {
    const playback = createFakePlayback();
    const drawn = fakeCanvas();
    let player!: PlayerState;
    const box = await show(() => {
      player = rememberPlayerState();
      VideoPlayer({ player, src: "/film.mp4", contentDescription: "Film" });
    });
    const video = box.querySelector("video")!;
    await player.play();
    playback.advance(video, 7000);
    await captureFrame(player);
    await captureFrame(player, 20_000);
    await settle();
    expect(drawn.map((d) => d.seconds)).toEqual([7, 20]);
    expect([video.currentTime, player.isPlaying]).toEqual([7, true]);
  });
});

describe("captions", () => {
  it("are drawn by the player, and by the browser with its own controls", async () => {
    createFakePlayback();
    const track = Object.assign(new EventTarget(), { kind: "captions", language: "id", label: "Indonesian", mode: "showing", activeCues: [{ text: "<b>Hello</b>\nall" }] });
    replaceInBrowser(HTMLVideoElement.prototype, "textTracks", Object.assign([track], { addEventListener() {} }));
    let player!: PlayerState;
    const box = await show(() => {
      player = rememberPlayerState();
      VideoPlayer({ player, src: "/film.mp4", contentDescription: "Film" });
    });
    expect([player.captionLanguage, player.captionTracks, track.mode]).toEqual(["id", [{ language: "id", label: "Indonesian" }], "hidden"]);
    expect(player.captionLines).toEqual(["Hello", "all"]);
    expect(box.textContent).toContain("Helloall");
    const menu = box.querySelector<HTMLSelectElement>('select[aria-label="Captions"]')!;
    expect(menu.value).toBe("id");
    menu.value = "";
    menu.dispatchEvent(new Event("change"));
    expect([player.captionLanguage, track.mode, player.captionLines.length]).toEqual([null, "disabled", 0]);
    player.toggleCaptions();
    expect(player.captionLanguage).toBe("id");
    leave();
    track.mode = "showing";
    await show(() => {
      player = rememberPlayerState();
      VideoPlayer({ player, src: "/film.mp4", contentDescription: "Film", controls: "native" });
    });
    expect([track.mode, player.captionLines]).toEqual(["showing", []]);
  });
});

/** The smallest file with the parts that matter. Sizes are one byte, except where the length is not known. */
const webm = ({ duration, seekHead = false, knownSize = false }: { duration?: number; seekHead?: boolean; knownSize?: boolean } = {}) => {
  const element = (id: number[], content: number[]) => [...id, 0x80 | content.length, ...content];
  const float = [...new Uint8Array(new Float64Array([duration ?? 0]).buffer)].reverse();
  const info = element([0x15, 0x49, 0xa9, 0x66], [
    ...element([0x2a, 0xd7, 0xb1], [0x0f, 0x42, 0x40]), ...(duration === undefined ? [] : element([0x44, 0x89], float)), ...element([0x4d, 0x80], [65, 66]),
  ]);
  const content = [...(seekHead ? element([0x11, 0x4d, 0x9b, 0x74], [1, 2]) : []), ...info, 0x1f, 0x43, 0xb6, 0x75, 0x01, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 9, 9, 9];
  return new Blob([new Uint8Array([
    ...element([0x1a, 0x45, 0xdf, 0xa3], [1, 2, 3]), 0x18, 0x53, 0x80, 0x67, ...(knownSize ? [0x40, content.length] : [0x01, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff]), ...content,
  ])], { type: "video/webm" });
};
const bytesOf = async (blob: Blob) => new Uint8Array(await blob.arrayBuffer());
const durationIn = (bytes: Uint8Array) => {
  const at = bytes.findIndex((b, i) => b === 0x44 && bytes[i + 1] === 0x89 && bytes[i + 2] === 0x88);
  return at < 0 ? null : new DataView(bytes.buffer, at + 3, 8).getFloat64(0);
};

describe("withWebmDuration", () => {
  it("adds the length and leaves the rest alone", async () => {
    const before = webm();
    const after = await withWebmDuration(before, 4321);
    const bytes = await bytesOf(after);
    expect([durationIn(bytes), after.type]).toEqual([4321, "video/webm"]);
    expect([...bytes.slice(-15)]).toEqual([...(await bytesOf(before)).slice(-15)]);
    expect(durationIn(await bytesOf(await withWebmDuration(webm({ duration: 0 }), 100)))).toBe(100);
    // A second time there is nothing to do, which also shows that the result can be read again.
    expect(await withWebmDuration(after, 1)).toBe(after);
  });
  it("corrects the size of the whole when there is one", async () => {
    const bytes = await bytesOf(await withWebmDuration(webm({ knownSize: true }), 10));
    const contentStart = 8 + 4 + 2;
    expect(((bytes[12] & 0x3f) << 8) | bytes[13]).toBe(bytes.length - contentStart);
  });
  it("does not touch files that are complete or unknown", async () => {
    for (const file of [webm({ duration: 500 }), webm({ seekHead: true }), new Blob(["not a video"]), new Blob([])]) {
      expect(await withWebmDuration(file, 4321)).toBe(file);
    }
  });
});

describe("bestRecordingType", () => {
  it("prefers what plays everywhere", () => {
    const types = (...known: string[]) => replaceInBrowser(globalThis, "MediaRecorder", { isTypeSupported: (t: string) => known.includes(t) });
    types("audio/mp4", "audio/webm;codecs=opus", "video/webm;codecs=vp8,opus");
    expect([bestRecordingType("audio"), bestRecordingType("video")]).toEqual(["audio/webm;codecs=opus", "video/webm;codecs=vp8,opus"]);
    types("audio/mp4", "audio/webm;codecs=opus", "audio/mp4;codecs=mp4a.40.2");
    expect([bestRecordingType("audio"), bestRecordingType("video")]).toEqual(["audio/mp4;codecs=mp4a.40.2", null]);
    replaceInBrowser(globalThis, "MediaRecorder", undefined);
    expect(bestRecordingType("audio")).toBeNull();
  });
});

describe("rememberVideoRecorder", () => {
  let recorder!: VideoRecorderState;
  const open = async (options?: VideoRecorderOptions, media?: FakeMediaOptions, recording?: Parameters<typeof createFakeRecorder>[0]) => {
    const devices = createFakeMediaDevices(media);
    const fake = createFakeRecorder(recording);
    const lock = createFakeWakeLock();
    createFakePlayback({ infoOf: () => ({ width: 720, height: 1280 }) });
    await show(() => { recorder = rememberVideoRecorder(options); });
    return { devices, fake, lock };
  };
  const wait = (millis: number) => new Promise((resolve) => setTimeout(resolve, millis));

  it("records picture and sound into one file, without the pauses", async () => {
    const { devices, fake, lock } = await open({ fileName: "story" });
    expect([recorder.isSupported, recorder.status]).toEqual([true, "idle"]);
    expect(await recorder.start()).toBe(true);
    expect(devices.running).toEqual(["video:Back camera", "audio:Microphone"]);
    await settle();
    expect(lock.isHeld).toBe(true);
    await wait(120);
    recorder.pause();
    expect([recorder.isPaused, fake.recorders[0].state]).toEqual([true, "paused"]);
    const { elapsedMs } = recorder;
    await wait(150);
    expect(recorder.elapsedMs).toBe(elapsedMs);
    recorder.resume();
    const [first, second] = await Promise.all([recorder.stop(), recorder.stop()]);
    expect(first).toBe(second);
    expect(first).toMatchObject({ width: 720, height: 1280 });
    expect([first!.file.name, first!.file.type]).toEqual(["story.mp4", "video/mp4"]);
    expect(first!.durationMs).toBeGreaterThanOrEqual(100);
    expect(first!.durationMs).toBeLessThan(230);
    expect([recorder.status, recorder.result, devices.running]).toEqual(["finished", first, []]);
  });

  it("stops by itself at the limit, and when the camera is unplugged", async () => {
    const { devices } = await open({ maxDurationMs: 100 });
    await recorder.start();
    await vi.waitFor(() => expect(recorder.status).toBe("finished"));
    expect([recorder.result!.durationMs, recorder.remainingMs]).toEqual([expect.any(Number), 0]);
    await recorder.start();
    devices.unplug("Back camera");
    devices.unplug("Microphone");
    await vi.waitFor(() => expect(recorder.status).toBe("finished"));
    expect(devices.running).toEqual([]);
  });

  it("drops everything on cancel and when the composable leaves", async () => {
    const { devices, fake } = await open();
    await recorder.start();
    recorder.cancel();
    expect([recorder.status, recorder.result, recorder.elapsedMs, devices.running, fake.recorders[0].state]).toEqual(["idle", null, 0, [], "inactive"]);
    const starting = recorder.start();
    recorder.cancel();
    expect([await starting, devices.running, recorder.status]).toEqual([false, [], "idle"]);
    await recorder.start();
    leave();
    await settle();
    expect([devices.running, recorder.result]).toEqual([[], null]);
  });

  it("does not record when the microphone is refused, unless sound is off", async () => {
    const permissions = createFakePermissions({ microphone: "denied" });
    const { devices } = await open({}, { permissions });
    expect([await recorder.start(), recorder.error!.kind, recorder.status]).toEqual([false, "denied", "idle"]);
    expect(devices.running).toEqual([]);
    leave();
    await open({ sound: false }, { permissions });
    expect(await recorder.start()).toBe(true);
  });

  it("switches the camera for the preview, not while recording", async () => {
    const { devices } = await open({ facing: "front", sound: false });
    await recorder.open();
    expect(await recorder.switchCamera()).toBe(true);
    expect(devices.running).toEqual(["video:Back camera"]);
    await recorder.start();
    expect(await recorder.switchCamera()).toBe(false);
  });

  it("is not supported where nothing can record", async () => {
    await open({}, {}, { types: [] });
    expect([recorder.isSupported, await recorder.start(), recorder.error!.kind]).toEqual([false, false, "unsupported"]);
  });
});
