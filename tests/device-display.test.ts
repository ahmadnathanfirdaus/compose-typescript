import { afterEach, describe, expect, it } from "vitest";
import { Element, flushSync, mutableStateOf, rememberElementRef } from "../src/framework.ts";
import {
  KeepScreenOn, rememberFullscreen, rememberKeepScreenOn, rememberPageVisibility, type FullscreenState, type KeepScreenOnState,
  type PageVisibilityState,
} from "../src/device/index.ts";
import { createFakeFullscreen, createFakePageVisibility, createFakeWakeLock, restoreBrowser } from "../src/device/testing.ts";
import { replaceInBrowser } from "../src/permissions/testing.ts";
import { cleanUp, leave, settle, show } from "./device-screen.ts";

afterEach(cleanUp);

describe("KeepScreenOn", () => {
  it("holds one lock for everyone, and lets go with the last", async () => {
    createFakePageVisibility();
    const lock = createFakeWakeLock();
    const [first, second] = [mutableStateOf(true), mutableStateOf(true)];
    await show(() => {
      if (first.value) KeepScreenOn();
      KeepScreenOn({ enabled: second.value });
    });
    expect([lock.isHeld, lock.requestCount]).toEqual([true, 1]);
    first.value = false;
    flushSync();
    expect(lock.isHeld).toBe(true);
    second.value = false;
    flushSync();
    expect(lock.isHeld).toBe(false);
  });

  it("takes the lock again when the tab returns, but not after leaving", async () => {
    const visibility = createFakePageVisibility();
    const lock = createFakeWakeLock();
    let state!: KeepScreenOnState;
    await show(() => { state = rememberKeepScreenOn(); });
    expect(state.isActive).toBe(true);
    visibility.setVisible(false);
    lock.release();
    expect(state.isActive).toBe(false);
    visibility.setVisible(true);
    await settle();
    expect([state.isActive, lock.requestCount]).toEqual([true, 2]);
    leave();
    visibility.setVisible(true);
    await settle();
    expect([lock.isHeld, lock.requestCount]).toEqual([false, 2]);
  });

  it("lets go of a lock that arrives after leaving, and reports a refusal", async () => {
    createFakePageVisibility();
    const lock = createFakeWakeLock();
    const showing = show(() => KeepScreenOn());
    leave();
    await showing;
    await settle();
    expect(lock.isHeld).toBe(false);
    lock.refuse();
    let state!: KeepScreenOnState;
    await show(() => { state = rememberKeepScreenOn(); });
    expect([state.isActive, state.error?.kind]).toEqual([false, "denied"]);
  });

  it("does nothing where the browser cannot", async () => {
    replaceInBrowser(window, "isSecureContext", true);
    replaceInBrowser(navigator, "wakeLock", undefined);
    let state!: KeepScreenOnState;
    await show(() => { state = rememberKeepScreenOn(); });
    expect([state.isSupported, state.isActive]).toEqual([false, false]);
    restoreBrowser();
  });
});

describe("rememberFullscreen", () => {
  let full!: FullscreenState;
  const openFor = (tag?: "div" | "video") => show(() => {
    const ref = rememberElementRef();
    if (tag) Element(tag, { ref });
    full = rememberFullscreen(tag && ref);
  });

  it("opens the page or one element, and follows Escape", async () => {
    const fake = createFakeFullscreen();
    await openFor();
    expect([full.isSupported, await full.open(), fake.element]).toEqual([true, true, document.documentElement]);
    fake.leave();
    expect(full.isFullscreen).toBe(false);
    cleanUp();
    const other = createFakeFullscreen();
    const box = await openFor("div");
    await full.toggle();
    expect([full.isFullscreen, other.element]).toEqual([true, box.firstElementChild]);
    await full.toggle();
    expect([full.isFullscreen, other.element]).toEqual([false, null]);
    await full.open();
    leave();
    expect(other.element).toBeNull();
  });

  it("on iPhone only works for a video", async () => {
    createFakeFullscreen({ supported: false });
    await openFor("div");
    expect([full.isSupported, await full.open(), full.error?.kind]).toEqual([false, false, "unsupported"]);
    leave();
    await openFor("video");
    expect([full.isSupported, await full.open(), full.isFullscreen]).toEqual([true, true, true]);
    await full.exit();
    expect(full.isFullscreen).toBe(false);
  });
});

describe("rememberPageVisibility", () => {
  it("follows the tab", async () => {
    const fake = createFakePageVisibility(false);
    let page!: PageVisibilityState;
    const seen: boolean[] = [];
    await show(() => {
      page = rememberPageVisibility();
      seen.push(page.isVisible);
    });
    expect([seen[0], page.isVisible]).toEqual([true, false]);
    fake.setVisible(true);
    expect(page.isVisible).toBe(true);
    leave();
    fake.setVisible(false);
    expect(page.isVisible).toBe(true);
  });
});
