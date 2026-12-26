import { afterEach, describe, expect, it } from "vitest";
import { Column, flushSync, mutableStateOf, renderToString } from "../src/framework.ts";
import { Text } from "../src/ui/index.ts";
import { CameraPreview, rememberCamera, type CameraOptions, type CameraState } from "../src/device/index.ts";
import { createFakeMediaDevices, type FakeMediaOptions } from "../src/device/testing.ts";
import { rememberPermissionState, type PermissionState } from "../src/permissions/index.ts";
import { createFakePermissions } from "../src/permissions/testing.ts";
import { cleanUp, leave, settle, show } from "./device-screen.ts";

afterEach(cleanUp);

let camera!: CameraState;
const open = async (options?: CameraOptions, media?: FakeMediaOptions) => {
  const fake = createFakeMediaDevices(media);
  const box = await show(() => {
    camera = rememberCamera(options);
    CameraPreview({ camera, contentDescription: "Camera" });
    Text(`${camera.isActive} ${camera.facing}`);
  });
  return { fake, box, video: box.querySelector("video")! };
};

describe("rememberCamera", () => {
  it("is off until start(), and stops when the composable leaves", async () => {
    const { fake, box, video } = await open();
    expect([camera.isSupported, fake.requests.length, video.srcObject]).toEqual([true, 0, null]);
    expect(await camera.start()).toBe(true);
    await settle();
    expect(box.textContent).toBe("true back");
    expect(video.srcObject).toBe(camera.stream);
    expect(fake.running).toEqual(["video:Back camera"]);
    expect(camera.resolution).toEqual({ width: 1280, height: 720 });
    camera.stop();
    await settle();
    expect([video.srcObject, camera.isActive, fake.running]).toEqual([null, false, []]);
    await camera.start();
    leave();
    expect(fake.running).toEqual([]);
  });

  it("closes a camera that opens after the composable left", async () => {
    const { fake } = await open();
    const starting = camera.start();
    leave();
    expect([await starting, fake.running, camera.stream]).toEqual([false, [], null]);
    expect(await camera.start()).toBe(false);
    expect(fake.running).toEqual([]);
  });

  it("switches between front and back, and mirrors only the front", async () => {
    const { fake, video } = await open({ facing: "front" });
    await camera.start();
    await settle();
    const mirrored = video.className;
    await camera.switchFacing();
    await settle();
    expect([camera.facing, camera.canSwitch, fake.running]).toEqual(["back", true, ["video:Back camera"]]);
    expect(video.className).not.toBe(mirrored);
    await camera.selectDevice("Front camera");
    expect([camera.facing, camera.deviceId]).toEqual(["front", "Front camera"]);
  });

  it("treats a webcam that does not say where it points as front", async () => {
    await open({}, { cameras: [{ label: "FaceTime HD" }] });
    await camera.start();
    expect([camera.facing, camera.canSwitch]).toEqual(["front", false]);
  });

  it("offers torch and zoom only where the camera has them", async () => {
    await open({}, { cameras: [{ label: "Back", facing: "back", torch: true, zoom: { min: 1, max: 5, step: 0.5 } }, { label: "Front", facing: "front" }] });
    await camera.start();
    expect([camera.hasTorch, camera.zoomRange, camera.zoom]).toEqual([true, { min: 1, max: 5, step: 0.5 }, 1]);
    expect([await camera.setTorch(true), camera.isTorchOn]).toEqual([true, true]);
    expect([await camera.setZoom(9), camera.zoom]).toEqual([true, 5]);
    await camera.setResolution({ width: 640, height: 480 });
    expect(camera.resolution).toEqual({ width: 640, height: 480 });
    await camera.switchFacing();
    expect([camera.hasTorch, camera.isTorchOn, camera.zoomRange, camera.zoom]).toEqual([false, false, null, 1]);
    expect([await camera.setTorch(true), camera.error?.kind]).toEqual([false, "unsupported"]);
  });

  it("takes a photo as a file, with and without a preview", async () => {
    const { video } = await open();
    expect([await camera.takePhoto(), camera.error?.message]).toEqual([null, "The camera is not on yet."]);
    await camera.start();
    await settle();
    const photo = (await camera.takePhoto({ name: "profile" }))!;
    expect([photo.name, photo.type, camera.error]).toEqual(["profile.jpg", "image/jpeg", null]);
    video.srcObject = null;
    expect((await camera.takePhoto({ type: "image/webp" }))!.name).toMatch(/^photo-\d+\.webp$/);
  });

  it("reports what went wrong as a value, with a message", async () => {
    const permissions = createFakePermissions({ camera: "denied" });
    const { fake } = await open({}, { permissions });
    expect([await camera.start(), camera.error?.kind]).toEqual([false, "denied"]);
    expect(camera.error?.message).toBe("Permission for the camera was not given.");
    permissions.set("camera", "granted");
    fake.setBusy(true);
    expect([await camera.start(), camera.error?.kind]).toEqual([false, "in-use"]);
    fake.setBusy(false);
    expect([await camera.start(), camera.error]).toEqual([true, null]);
    fake.unplug("Back camera");
    await settle();
    expect([camera.isActive, camera.error?.kind, camera.devices.length]).toEqual([false, "not-found", 1]);
    cleanUp();
    await open({}, { cameras: [] });
    expect([await camera.start(), camera.error?.kind]).toEqual([false, "not-found"]);
  });

  it("says why it is not supported", async () => {
    createFakePermissions({ camera: "unsupported" });
    const hook = () => { camera = rememberCamera(); };
    await show(hook);
    expect([camera.isSupported, camera.unsupportedReason?.kind]).toEqual([false, "unsupported"]);
    expect([await camera.start(), camera.error?.kind]).toEqual([false, "unsupported"]);
    cleanUp();
    createFakePermissions({}, { insecure: true });
    await show(hook);
    expect([camera.isSupported, camera.unsupportedReason?.kind]).toEqual([false, "insecure"]);
  });

  it("shares one running camera between composables until the last one leaves", async () => {
    const permissions = createFakePermissions();
    const fake = createFakeMediaDevices({ permissions });
    const cameras: CameraState[] = [];
    const both = mutableStateOf(true);
    const One = ({ index }: { index: number }) => { cameras[index] = rememberCamera(); };
    await show(() => Column(() => {
      if (both.value) One({ index: 0 });
      One({ index: 1 });
    }));
    await Promise.all(cameras.map((c) => c.start()));
    expect([permissions.asked, fake.requests.length, cameras[1].isActive]).toEqual([["camera"], 1, true]);
    expect(cameras[0].stream).not.toBe(cameras[1].stream);
    both.value = false;
    flushSync();
    expect(cameras[1].stream!.getTracks()[0].readyState).toBe("live");
    cameras[1].stop();
    expect(fake.running).toEqual([]);
  });

  it("tells the permission state what was answered, also in browsers that report nothing", async () => {
    createFakeMediaDevices({ permissions: createFakePermissions({}, { unknownNames: ["camera"] }) });
    let permission!: PermissionState;
    await show(() => {
      camera = rememberCamera();
      permission = rememberPermissionState("camera");
    });
    expect(permission.status).toBe("prompt");
    await camera.start();
    await settle();
    expect(permission.status).toBe("granted");
  });
});

describe("CameraPreview", () => {
  it("can play inline without a click, and has a name", () => {
    const { html } = renderToString(() => CameraPreview({ camera: rememberCamera(), contentDescription: "Front camera" }));
    expect(html).toMatch(/<video[^>]* playsinline/);
    expect(html).toMatch(/<video[^>]* muted/);
    expect(html).toContain('aria-label="Front camera"');
  });
});
