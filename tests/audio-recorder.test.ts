import { afterEach, describe, expect, it, vi } from "vitest";
import { rememberAudioPlayerState, rememberAudioRecorder, type AudioPlayerState, type AudioRecorderOptions, type AudioRecorderState } from "../src/audio/index.ts";
import { AudioPlayer } from "../src/ui/audio/index.ts";
import { captureAsWav, wavFile } from "../src/audio/wav-capture.ts";
import { createFakeAudioDecoder, createFakePlayback, createFakeRecorder } from "../src/audio/testing.ts";
import { createFakeMediaDevices, replaceInBrowser, type FakeMediaOptions } from "../src/device/testing.ts";
import { createFakePermissions } from "../src/permissions/testing.ts";
import { cleanUp, duringExport, leave, settle, show } from "./device-screen.ts";

afterEach(cleanUp);

let recorder!: AudioRecorderState;
const open = async (options?: AudioRecorderOptions, media?: FakeMediaOptions, recording?: Parameters<typeof createFakeRecorder>[0]) => {
  const devices = createFakeMediaDevices(media);
  const fake = createFakeRecorder(recording);
  createFakeAudioDecoder([0.5, 1]);
  await show(() => { recorder = rememberAudioRecorder(options); });
  return { devices, fake };
};
const wait = (millis: number) => new Promise((resolve) => setTimeout(resolve, millis));

describe("rememberAudioRecorder", () => {
  it("gives a file with its length and waveform", async () => {
    const { devices } = await open({ waveformBars: 2 });
    expect(await recorder.finish()).toBeNull();
    expect(await recorder.start()).toBe(true);
    expect([recorder.isRecording, devices.running]).toEqual([true, ["audio:Microphone"]]);
    devices.setLoudness(1);
    await vi.waitFor(() => expect(recorder.recentLevels.at(-1)).toBe(1));
    expect(recorder.level).toBe(1);
    const recording = (await recorder.finish())!;
    expect([recording.file.name, recording.file.type, recording.waveform]).toEqual(["recording.m4a", "audio/mp4", [0.5, 1]]);
    expect(recording.durationMs).toBeGreaterThan(90);
    expect([recorder.status, recorder.result, devices.running]).toEqual(["finished", recording, []]);
    expect(await recorder.finish()).toBe(recording);
    recorder.cancel();
    expect([recorder.status, recorder.result]).toEqual(["idle", null]);
  });

  it("uses the measured levels when the browser cannot read its own file", async () => {
    const { devices } = await open({ waveformBars: 3 });
    createFakeAudioDecoder("unreadable");
    devices.setLoudness(1);
    await recorder.start();
    await wait(250);
    expect((await recorder.finish())!.waveform).toEqual([1, 1, 1]);
  });

  it("pauses, finishes at the limit, and tells what is left", async () => {
    await open({ maxDurationMs: 200 });
    expect(recorder.remainingMs).toBe(200);
    await recorder.start();
    recorder.pause();
    await wait(250);
    expect(recorder.status).toBe("paused");
    recorder.resume();
    await vi.waitFor(() => expect(recorder.status).toBe("finished"));
    expect(recorder.remainingMs).toBe(0);
  });

  it("finishes with what it has when the microphone is unplugged", async () => {
    const { devices } = await open();
    await recorder.start();
    await wait(110);
    devices.unplug("Microphone");
    await vi.waitFor(() => expect(recorder.status).toBe("finished"));
    expect(recorder.result!.file.size).toBeGreaterThan(0);
  });

  it("records from the chosen microphone", async () => {
    const { devices } = await open({}, { microphones: ["Built-in", "Headset"] });
    await recorder.microphone.selectDevice("Headset");
    await recorder.start();
    expect(devices.running).toEqual(["audio:Headset"]);
  });

  it("reports a refusal, and can be tried again", async () => {
    const permissions = createFakePermissions();
    permissions.answer("microphone", "dismissed");
    await open({}, { permissions });
    expect([await recorder.start(), recorder.error!.kind, recorder.status]).toEqual([false, "denied", "idle"]);
    permissions.answer("microphone", "granted");
    expect([await recorder.start(), recorder.error]).toEqual([true, null]);
  });

  it("leaves nothing running, and gives no result after leaving", async () => {
    const { devices, fake } = await open();
    await recorder.start();
    const finishing = recorder.finish();
    leave();
    expect([await finishing, devices.running, fake.recorders[0].state]).toEqual([null, [], "inactive"]);
  });

  it("pauses what the page is playing", async () => {
    createFakeMediaDevices();
    createFakeRecorder();
    createFakePlayback();
    let player!: AudioPlayerState;
    await show(() => {
      player = rememberAudioPlayerState();
      AudioPlayer({ player, src: "/song.mp3", contentDescription: "Song" });
      recorder = rememberAudioRecorder();
    });
    await player.play();
    await recorder.start();
    expect(player.isPlaying).toBe(false);
  });

  it("does not touch the browser during export", () => {
    expect(duringExport(() => rememberAudioRecorder(), (r) => [r.isSupported, r.status])).toEqual([false, "idle"]);
  });
});

describe("recording as WAV", () => {
  /** Only what the fallback uses. */
  const fakeProcessor = () => {
    const node = { onaudioprocess: null as ((e: object) => void) | null, connect() {}, disconnect() {} };
    const close = vi.fn(async () => {});
    replaceInBrowser(globalThis, "AudioContext", class {
      sampleRate = 48_000;
      destination = {};
      resume = async () => {};
      close = close;
      createMediaStreamSource = () => ({ connect() {}, disconnect() {} });
      createScriptProcessor = () => node;
    });
    return { close, hear: (samples: number[]) => node.onaudioprocess?.({ inputBuffer: { getChannelData: () => Float32Array.from(samples) } }) };
  };

  it("writes a header that players understand", async () => {
    const view = new DataView(await wavFile([new Int16Array([1, 2]), new Int16Array([3])], 16_000).arrayBuffer());
    const text = (at: number) => String.fromCharCode(...new Uint8Array(view.buffer, at, 4));
    expect([text(0), text(8), text(12), text(36)]).toEqual(["RIFF", "WAVE", "fmt ", "data"]);
    expect([view.getUint32(4, true), view.getUint32(24, true), view.getUint32(28, true), view.getUint32(40, true), view.byteLength]).toEqual([42, 16_000, 32_000, 6, 50]);
  });

  it("averages down to a speech rate, leaves out pauses, and closes", async () => {
    const { hear, close } = fakeProcessor();
    const capture = captureAsWav({} as MediaStream);
    hear([0.3, 0.6, 0.9, -1, -1, -1]);
    capture.pause();
    hear([1, 1, 1]);
    capture.resume();
    hear([0, 0, 0]);
    const samples = new Int16Array((await (await capture.stop()).arrayBuffer()).slice(44));
    expect([...samples].map((s) => Math.round((s / 0x7fff) * 10) / 10)).toEqual([0.6, -1, 0]);
    expect(close).toHaveBeenCalledOnce();
  });

  it("is what a browser without a recorder gets", async () => {
    const { hear } = fakeProcessor();
    const processor = globalThis.AudioContext;
    await open({}, {}, { types: [] });
    replaceInBrowser(globalThis, "AudioContext", processor);
    // The level meter needs parts that this fake does not have.
    Object.assign(processor.prototype, { createAnalyser: () => ({ fftSize: 0, getFloatTimeDomainData() {} }) });
    expect(await recorder.start()).toBe(true);
    hear([0.5, 0.5, 0.5]);
    const recording = await recorder.finish();
    expect([recording!.file.name, recording!.file.type]).toEqual(["recording.wav", "audio/wav"]);
    await settle();
  });
});
