import { afterEach, describe, expect, it } from "vitest";
import { rememberMicrophone, rememberScreenCapture, type MicrophoneState, type ScreenCaptureState } from "../src/device/index.ts";
import { createFakeMediaDevices } from "../src/device/testing.ts";
import { createFakePermissions } from "../src/permissions/testing.ts";
import { cleanUp, leave, nextFrame, settle, show } from "./device-screen.ts";

afterEach(cleanUp);

describe("rememberMicrophone", () => {
  let mic!: MicrophoneState;
  const open = () => show(() => { mic = rememberMicrophone(); });

  it("gives a stream and its level, and stops when the composable leaves", async () => {
    const fake = createFakeMediaDevices();
    await open();
    expect(await mic.start()).toBe(true);
    fake.setLoudness(0.1); // -20 dB
    await nextFrame();
    expect(mic.level).toBeCloseTo(0.67, 2);
    fake.setLoudness(0);
    await nextFrame();
    expect(mic.level).toBe(0);
    leave();
    expect([fake.running, mic.stream, mic.level]).toEqual([[], null, 0]);
  });

  it("mutes without closing, also before the start", async () => {
    const fake = createFakeMediaDevices();
    await open();
    mic.setMuted(true);
    await mic.start();
    fake.setLoudness(1);
    await nextFrame();
    expect([mic.isMuted, mic.stream!.getAudioTracks()[0].enabled, mic.level]).toEqual([true, false, 0]);
    mic.setMuted(false);
    await nextFrame();
    expect([mic.level, fake.running]).toEqual([1, ["audio:Microphone"]]);
  });

  it("lists devices with names once allowed, and changes to another one while running", async () => {
    const fake = createFakeMediaDevices({ microphones: ["Built-in", "Headset"] });
    await open();
    expect(mic.devices.map((d) => d.label)).toEqual(["Microphone 1", "Microphone 2"]);
    await mic.start();
    await settle();
    expect(mic.devices.map((d) => d.label)).toEqual(["Built-in", "Headset"]);
    await mic.selectDevice("Headset");
    expect([mic.deviceId, fake.running]).toEqual(["Headset", ["audio:Headset"]]);
  });

  it("reports a refusal", async () => {
    createFakeMediaDevices({ permissions: createFakePermissions({ microphone: "denied" }) });
    await open();
    expect([await mic.start(), mic.error?.kind, mic.isStarting]).toEqual([false, "denied", false]);
  });
});

describe("rememberScreenCapture", () => {
  let screen!: ScreenCaptureState;
  const open = () => show(() => { screen = rememberScreenCapture(); });

  it("follows the stop button of the browser, and stops when the composable leaves", async () => {
    const fake = createFakeMediaDevices();
    await open();
    await screen.start({ audio: true });
    expect(fake.running).toEqual(["video:Screen", "audio:Screen"]);
    fake.unplug("Screen");
    expect([screen.isActive, screen.error, fake.running]).toEqual([false, null, []]);
    await screen.start();
    leave();
    expect(fake.running).toEqual([]);
  });

  it("is not supported on phones", async () => {
    createFakeMediaDevices({ screen: false });
    await open();
    expect([screen.isSupported, await screen.start(), screen.error?.kind]).toEqual([false, false, "unsupported"]);
  });
});
