import { afterEach, describe, expect, it } from "vitest";
import { renderToString } from "../src/framework.ts";
import { Text, PermissionGate } from "../src/ui/index.ts";
import {
  rememberMultiplePermissionsState, rememberPermissionState, type MultiplePermissionsState, type PermissionName, type PermissionState,
} from "../src/permissions/index.ts";
import { createFakePermissions } from "../src/permissions/testing.ts";
import { createFakeMediaDevices, createFakePageVisibility } from "../src/device/testing.ts";
import { cleanUp, duringExport, leave, settle, show } from "./device-screen.ts";

afterEach(cleanUp);

let state!: PermissionState;
const follow = (name: PermissionName) => show(() => {
  state = rememberPermissionState(name);
  Text(`${state.status} ${state.isReady}`);
});
const ALL: PermissionName[] = ["camera", "microphone", "geolocation", "notifications", "clipboard-read", "persistent-storage"];

describe("reading a permission", () => {
  it.each(ALL)("%s: granted, denied, and prompt, without asking", async (name) => {
    for (const status of ["granted", "denied", "prompt"] as const) {
      const permissions = createFakePermissions({ [name]: status });
      const box = await follow(name);
      expect([box.textContent, state.isGranted, state.isPermanentlyDenied]).toEqual([`${status} true`, status === "granted", status === "denied"]);
      expect(permissions.asked).toEqual([]);
      cleanUp();
    }
  });

  it.each([...ALL, "motion"] as PermissionName[])("%s: unsupported, with the reason", async (name) => {
    createFakePermissions({ [name]: "unsupported" });
    await follow(name);
    expect([state.status, state.unsupportedReason?.kind]).toEqual(["unsupported", "unsupported"]);
    expect(await state.request()).toBe("unsupported");
    cleanUp();
    createFakePermissions({ [name]: "granted" }, { insecure: true });
    await follow(name);
    expect([state.status, state.unsupportedReason?.kind]).toEqual(["unsupported", "insecure"]);
    expect(state.unsupportedReason?.message).toContain("HTTPS");
  });

  it("starts the same as the exported HTML, also when the answer is known already", async () => {
    createFakePermissions({ camera: "granted" });
    const seen: string[] = [];
    const screen = () => {
      state = rememberPermissionState("camera");
      seen.push(`${state.status} ${state.isReady}`);
    };
    await show(screen);
    leave();
    seen.length = 0;
    await show(screen);
    expect(seen[0]).toBe("prompt false");
    expect(seen.at(-1)).toBe("granted true");
    expect(duringExport(() => rememberPermissionState("camera"), (s) => [s.status, s.isReady])).toEqual(["prompt", false]);
  });

  it("follows changes, and stops when the last screen leaves", async () => {
    const permissions = createFakePermissions();
    const box = await follow("camera");
    permissions.set("camera", "granted");
    await settle();
    expect(box.textContent).toBe("granted true");
    leave();
    const before = state;
    permissions.set("camera", "denied");
    await settle();
    expect(before.status).toBe("granted");
  });

  it("checks again when the tab returns, for browsers that do not report changes", async () => {
    const visibility = createFakePageVisibility();
    let permission = "denied";
    createFakePermissions();
    const box = await follow("notifications");
    Object.defineProperty(Notification, "permission", { get: () => permission });
    visibility.setVisible(true);
    await settle();
    expect(box.textContent).toBe("denied true");
    permission = "granted";
    visibility.setVisible(false);
    await settle();
    expect(box.textContent).toBe("denied true");
    visibility.setVisible(true);
    await settle();
    expect(box.textContent).toBe("granted true");
  });
});

describe("asking", () => {
  it.each(ALL)("%s: yes and no", async (name) => {
    const permissions = createFakePermissions();
    await follow(name);
    expect(await state.request()).toBe("granted");
    expect(state.isGranted).toBe(true);
    cleanUp();
    const refusing = createFakePermissions();
    refusing.answer(name, "denied");
    await follow(name);
    expect(await state.request()).toBe("denied");
    expect([state.isPermanentlyDenied, state.shouldShowRationale]).toEqual([true, false]);
    expect([permissions.asked, refusing.asked]).toEqual([[name], [name]]);
  });

  it("two buttons at once give one question", async () => {
    const permissions = createFakePermissions();
    await follow("geolocation");
    expect(await Promise.all([state.request(), state.request()])).toEqual(["granted", "granted"]);
    expect(permissions.asked).toEqual(["geolocation"]);
  });

  it("tells never asked from closed before, also on the next visit", async () => {
    const permissions = createFakePermissions();
    permissions.answer("camera", "dismissed");
    await follow("camera");
    expect(state.shouldShowRationale).toBe(false);
    expect(await state.request()).toBe("prompt");
    expect([state.shouldShowRationale, state.isPermanentlyDenied]).toEqual([true, false]);
    expect(localStorage.getItem("compose-typescript-refused:camera")).toBe("1");
    permissions.answer("camera", "granted");
    await state.request();
    expect(state.shouldShowRationale).toBe(false);
    expect(localStorage.getItem("compose-typescript-refused:camera")).toBeNull();
  });

  it("a name the browser does not know stays prompt until asked, and a refusal is not final", async () => {
    const permissions = createFakePermissions({}, { unknownNames: ["clipboard-read"] });
    permissions.answer("clipboard-read", "denied");
    await follow("clipboard-read");
    expect(state.status).toBe("prompt");
    expect(await state.request()).toBe("prompt");
    expect(state.shouldShowRationale).toBe(true);
  });

  it("keeps a yes for this visit when the browser does not know the name", async () => {
    createFakePermissions({}, { unknownNames: ["camera"] });
    await follow("camera");
    expect(await state.request()).toBe("granted");
  });

  it("asks for motion on iPhone only", async () => {
    createFakePermissions();
    await follow("motion");
    expect(state.status).toBe("granted");
    cleanUp();
    const iphone = createFakePermissions({ motion: "prompt" }, { unknownNames: ["motion"] });
    iphone.answer("motion", "denied");
    await follow("motion");
    expect(state.status).toBe("prompt");
    expect(await state.request()).toBe("denied");
  });

  it("a missing camera is an error, not a refusal", async () => {
    const permissions = createFakePermissions();
    createFakeMediaDevices({ permissions, cameras: [] });
    await follow("camera");
    expect(await state.request()).toBe("prompt");
    expect([state.error?.kind, state.shouldShowRationale]).toEqual(["not-found", false]);
  });
});

describe("several permissions", () => {
  let all!: MultiplePermissionsState;
  const followAll = (names: PermissionName[]) => show(() => {
    all = rememberMultiplePermissionsState(names);
    Text(`${all.allGranted}`);
  });

  it("asks only for what is missing, camera and microphone in one question", async () => {
    const permissions = createFakePermissions({ geolocation: "granted" });
    const media = createFakeMediaDevices({ permissions });
    const box = await followAll(["camera", "microphone", "geolocation", "notifications"]);
    expect(all.revoked.map((p) => p.name)).toEqual(["camera", "microphone", "notifications"]);
    permissions.answer("notifications", "denied");
    expect(await all.request()).toEqual({ camera: "granted", microphone: "granted", notifications: "denied" });
    expect(media.requests).toEqual([{ video: true, audio: true }]);
    expect(media.running).toEqual([]);
    expect(all.revoked.map((p) => p.name)).toEqual(["notifications"]);
    permissions.set("notifications", "granted");
    await settle();
    expect(box.textContent).toBe("true");
  });

  it("asks one by one when a computer has no camera", async () => {
    const permissions = createFakePermissions();
    createFakeMediaDevices({ permissions, cameras: [] });
    await followAll(["camera", "microphone"]);
    expect(await all.request()).toEqual({ camera: "prompt", microphone: "granted" });
    expect(all.permissions[0].error?.kind).toBe("not-found");
  });
});

describe("PermissionGate", () => {
  const open = () => show(() => PermissionGate({
    state: rememberPermissionState("camera"), title: "Camera", reason: "For your picture.", askLabel: "Allow",
    deniedText: "Open the settings.", unsupportedText: "Not in this browser.", alternative: () => Text("Upload instead"),
  }, () => Text("Viewfinder")));

  it("explains first, asks from the button, and then shows the content", async () => {
    const permissions = createFakePermissions();
    const box = await open();
    expect([box.textContent, permissions.asked]).toEqual(["CameraFor your picture.AllowUpload instead", []]);
    box.querySelector("button")!.click();
    await settle();
    expect([box.textContent, permissions.asked]).toEqual(["Viewfinder", ["camera"]]);
  });

  it("tells what to do after a refusal, and reacts when the settings change", async () => {
    const permissions = createFakePermissions({ camera: "denied" });
    const box = await open();
    expect([box.textContent, box.querySelector("button")]).toEqual(["CameraOpen the settings.Upload instead", null]);
    permissions.set("camera", "granted");
    await settle();
    expect(box.textContent).toBe("Viewfinder");
  });

  it("says why asking failed, such as without a camera", async () => {
    createFakePermissions();
    createFakeMediaDevices({ cameras: [] });
    const box = await show(() => PermissionGate({
      state: rememberPermissionState("camera"), title: "Camera", reason: "Why.", askLabel: "Allow", deniedText: "", unsupportedText: "",
      failedText: (error) => `Failed: ${error.kind}`,
    }, () => Text("Viewfinder")));
    box.querySelector("button")!.click();
    await settle();
    expect(box.querySelector("[role=alert]")!.textContent).toBe("Failed: not-found");
  });

  it("says when the browser cannot do it, and stays empty in exported HTML", async () => {
    createFakePermissions({ camera: "unsupported" });
    expect((await open()).textContent).toBe("CameraNot in this browser.Upload instead");
    expect(renderToString(() => PermissionGate({
      state: rememberPermissionState("camera"), title: "Camera", reason: "", askLabel: "", deniedText: "", unsupportedText: "",
    }, () => Text("Viewfinder"))).html).toBe("");
  });
});
