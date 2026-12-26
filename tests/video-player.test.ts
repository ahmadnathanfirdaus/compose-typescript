import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { flushSync, mutableStateOf, renderComposable, renderToString } from "../src/framework.ts";
import { Text } from "../src/ui/index.ts";
import { countRuns } from "../src/testing/index.ts";
import { rememberPlayerState, type PlaybackOptions, type PlayerState } from "../src/video/index.ts";
import { VideoPlayer, type VideoPlayerProps } from "../src/ui/video/index.ts";
import { createFakePlayback, type FakePlaybackOptions } from "../src/video/testing.ts";
import { createFakeFullscreen, createFakePageVisibility, replaceInBrowser } from "../src/device/testing.ts";
import { cleanUp, leave, nextFrame, settle, show } from "./device-screen.ts";

let player!: PlayerState;
beforeEach(() => localStorage.clear());
afterEach(() => {
  cleanUp();
  vi.useRealTimers();
});

const open = async (props: Partial<VideoPlayerProps> = {}, options?: PlaybackOptions, fakes?: FakePlaybackOptions) => {
  const playback = createFakePlayback(fakes);
  const box = await show(() => {
    player = rememberPlayerState(options);
    VideoPlayer({ player, src: "/film.mp4", contentDescription: "Film", ...props });
  });
  const video = box.querySelector("video")!;
  await playback.load(video);
  await settle();
  const root = box.firstElementChild as HTMLElement;
  const button = (name: string) => box.querySelector<HTMLElement>(`button[aria-label="${name}"]`);
  const press = async (key: string, target: Element = root, init: KeyboardEventInit = {}) => {
    const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init });
    target.dispatchEvent(event);
    await settle();
    return event.defaultPrevented;
  };
  return { playback, box, video, root, button, press, slider: () => box.querySelector<HTMLElement>("[role=slider]")! };
};

describe("exported HTML", () => {
  it("is a plain video with controls that works by itself", () => {
    const { html } = renderToString(() => VideoPlayer({
      src: "/film.mp4", poster: "/film.jpg", contentDescription: "Film", width: 1920, height: 1080,
      captions: [{ src: "/id.vtt", srclang: "id", label: "Indonesian", default: true }],
    }));
    expect(html).toMatch(/<video [^>]*src="\/film.mp4"/);
    expect(html).toMatch(/<video [^>]*poster="\/film.jpg"[^>]*/);
    expect(html).toMatch(/<video [^>]* controls/);
    expect(html).toContain('aria-label="Film"');
    expect(html).toMatch(/<track [^>]*kind="captions"[^>]*default/);
    expect(html).not.toContain("<button");
  });

  it("becomes the player without a new element, also when it is playing already", async () => {
    const playback = createFakePlayback();
    const page = () => {
      player = rememberPlayerState();
      VideoPlayer({ player, src: "/film.mp4", contentDescription: "Film" });
    };
    const box = document.createElement("div");
    document.body.append(box);
    box.innerHTML = renderToString(page).html;
    const video = box.querySelector("video")!;
    await playback.load(video);
    await video.play();
    playback.advance(video, 4000);
    const app = renderComposable(box, page);
    await settle();
    expect(box.querySelector("video")).toBe(video);
    expect([player.isPlaying, player.positionMs, video.currentTime, video.controls]).toEqual([true, 4000, 4, false]);
    app.dispose();
    box.remove();
  });

  it("lists several formats as <source>, and has no controls when asked", () => {
    const { html } = renderToString(() => VideoPlayer({
      sources: [{ src: "/a.webm", type: "video/webm" }, { src: "/a.mp4", type: "video/mp4" }], contentDescription: "Film", controls: "none", loop: true,
    }));
    expect(html).toMatch(/<source src="\/a.webm" type="video\/webm"/);
    expect(html).not.toMatch(/<video[^>]* (controls|src)/);
    expect(html).toMatch(/<video[^>]* loop/);
  });

  it("does not touch the browser", () => {
    vi.stubGlobal("navigator", undefined);
    vi.stubGlobal("window", undefined);
    vi.stubGlobal("document", undefined);
    try {
      expect(() => renderToString(() => VideoPlayer({ src: "/a.mp4", contentDescription: "Film", autoplayWhenVisible: true, mediaInfo: { title: "x" } }))).not.toThrow();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe("rememberPlayerState", () => {
  it("follows the element", async () => {
    const { playback, video } = await open();
    expect([player.isPlaying, player.durationMs, player.positionMs, player.size]).toEqual([false, 60_000, 0, { width: 1280, height: 720 }]);
    expect(await player.play()).toBe(true);
    playback.advance(video, 1500);
    playback.setBuffered(video, 20_000);
    expect([player.isPlaying, player.positionMs, player.bufferedMs]).toEqual([true, 1500, 20_000]);
    playback.setStalled(video, true);
    expect([player.isLoading, player.isPlaying]).toEqual([true, true]);
    playback.setStalled(video, false);
    expect(player.isLoading).toBe(false);
    playback.advance(video, 60_000);
    expect([player.hasEnded, player.isPlaying, player.positionMs]).toEqual([true, false, 60_000]);
    await player.play();
    expect([player.hasEnded, player.positionMs]).toEqual([false, 0]);
    leave();
    expect(playback.playing).toEqual([]);
  });

  it("seeks, also before the file is known, and never outside of it", async () => {
    const playback = createFakePlayback();
    const box = await show(() => {
      player = rememberPlayerState({ startAtMs: 5000 });
      VideoPlayer({ player, src: "/film.mp4", contentDescription: "Film" });
    });
    const video = box.querySelector("video")!;
    expect([player.positionMs, video.currentTime]).toEqual([5000, 0]);
    player.seekTo(8000);
    await playback.load(video);
    expect([player.positionMs, video.currentTime]).toEqual([8000, 8]);
    player.seekBy(-20_000);
    expect(video.currentTime).toBe(0);
    player.seekTo(999_999);
    expect([video.currentTime, player.positionMs]).toEqual([60, 60_000]);
  });

  it("applies volume and speed from before the element was there, and keeps the speed after loading again", async () => {
    const { playback, video } = await open({}, { volume: 0.4, rate: 1.5, muted: true });
    expect([video.volume, video.playbackRate, video.muted]).toEqual([0.4, 1.5, true]);
    player.setVolume(0.8);
    expect([player.isMuted, player.volume]).toEqual([false, 0.8]);
    await player.play();
    playback.advance(video, 1000);
    expect(player.positionMs).toBe(1500);
    player.retry();
    await settle();
    expect(video.playbackRate).toBe(1.5);
  });

  it("knows that a phone does not let the page change the volume", async () => {
    const { box } = await open({}, {}, { hasFixedVolume: true });
    expect(player.canSetVolume).toBe(false);
    expect(box.querySelector("input[type=range]")).toBeNull();
  });

  it("starts later when play() was called too early, and stays paused when the browser refuses", async () => {
    createFakePlayback();
    const shown = mutableStateOf(false);
    const box = await show(() => {
      player = rememberPlayerState();
      if (shown.value) VideoPlayer({ player, src: "/film.mp4", contentDescription: "Film" });
    });
    expect(await player.play()).toBe(false);
    shown.value = true;
    await settle();
    expect(player.isPlaying).toBe(true);
    expect(box.querySelector("video")!.paused).toBe(false);
    cleanUp();
    await open({}, {}, { blocksSound: true });
    expect([await player.play(), player.isPlaying, player.error]).toEqual([false, false, null]);
  });

  it("comes back to where the person stopped, but not near the end", async () => {
    const first = await open({}, { rememberPositionAs: "film-1" });
    await player.play();
    first.playback.advance(first.video, 30_000);
    leave();
    const second = await open({}, { rememberPositionAs: "film-1" });
    expect([player.positionMs, second.video.currentTime]).toEqual([30_000, 30]);
    await player.play();
    second.playback.advance(second.video, 28_000);
    leave();
    await open({}, { rememberPositionAs: "film-1" });
    expect(player.positionMs).toBe(0);
  });

  it("moves smoothly without recomposition, and only while someone watches", async () => {
    const { playback, video, box } = await open();
    await player.play();
    await settle();
    const fill = [...box.querySelectorAll<HTMLElement>("[role=slider] div div")].at(-1)!;
    const runs = await countRuns(async () => {
      video.currentTime = 30;
      await nextFrame();
      await nextFrame();
    });
    expect(fill.closest("[role=slider]")!.innerHTML).toContain("scale(0.5,1)");
    // The jump itself changes the seconds that are shown.
    expect(runs.total).toBeGreaterThan(0);
    const idle = await countRuns(async () => {
      for (let i = 0; i < 4; i++) {
        playback.advance(video, 20);
        await nextFrame();
      }
    });
    expect(idle.total).toBe(0);
    leave();
    const frames = vi.spyOn(globalThis, "requestAnimationFrame");
    await new Promise((resolve) => setTimeout(resolve, 40));
    expect(frames).not.toHaveBeenCalled();
    frames.mockRestore();
  });

  it("plays the new video when the address changes while playing", async () => {
    const playback = createFakePlayback();
    const src = mutableStateOf("/a.mp4");
    const box = await show(() => {
      player = rememberPlayerState();
      VideoPlayer({ player, src: src.value, contentDescription: "Film" });
    });
    const video = box.querySelector("video")!;
    await player.play();
    playback.advance(video, 9000);
    src.value = "/b.mp4";
    await settle();
    await settle();
    expect([video.getAttribute("src"), player.isPlaying, player.positionMs]).toEqual(["/b.mp4", true, 0]);
  });
});

describe("one player with sound", () => {
  const two = async (options: PlaybackOptions = {}) => {
    createFakePlayback();
    const players: PlayerState[] = [];
    await show(() => {
      for (const src of ["/a.mp4", "/b.mp4"]) {
        const p = rememberPlayerState(options);
        players.push(p);
        VideoPlayer({ player: p, src, contentDescription: src });
      }
    });
    return players;
  };
  it("pauses the other one, unless it is muted or opted out", async () => {
    const [a, b] = await two();
    await a.play();
    await b.play();
    expect([a.isPlaying, b.isPlaying]).toEqual([false, true]);
    a.setMuted(true);
    await a.play();
    expect([a.isPlaying, b.isPlaying]).toEqual([true, true]);
    a.setMuted(false);
    expect([a.isPlaying, b.isPlaying]).toEqual([true, false]);
    cleanUp();
    const [c, d] = await two({ exclusiveSound: false });
    await c.play();
    await d.play();
    expect([c.isPlaying, d.isPlaying]).toEqual([true, true]);
  });
});

describe("controls", () => {
  it("replace those of the browser once the page is alive", async () => {
    const { video, button, root } = await open();
    expect(video.controls).toBe(false);
    expect([root.getAttribute("role"), root.getAttribute("aria-label")]).toEqual(["group", "Film"]);
    button("Play")!.click();
    await settle();
    expect(player.isPlaying).toBe(true);
    expect(document.activeElement).toBe(root);
    button("Pause")!.click();
    await settle();
    expect(player.isPlaying).toBe(false);
    cleanUp();
    const native = await open({ controls: "native" });
    expect([native.video.controls, native.button("Play"), native.video.getAttribute("aria-label")]).toEqual([true, null, "Film"]);
  });

  it("speak the language of the page", async () => {
    const { button, slider, playback, video } = await open({ labels: { play: "Start", mute: "Silence", position: (at, of) => `${at} out of ${of}` } });
    expect([button("Start"), button("Silence")].every(Boolean)).toBe(true);
    await player.play();
    playback.advance(video, 5000);
    await settle();
    expect(slider().getAttribute("aria-valuetext")).toBe("0:05 out of 1:00");
    expect(slider().getAttribute("aria-valuenow")).toBe("5");
  });

  it("hide while playing, and return with the pointer or the keyboard", async () => {
    const { root, playback, video, press, slider } = await open();
    const bar = slider().parentElement!;
    const shown = bar.className;
    vi.useFakeTimers();
    await player.play();
    flushSync();
    expect(bar.className).toBe(shown);
    vi.advanceTimersByTime(3000);
    flushSync();
    expect(bar.className).not.toBe(shown);
    root.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerType: "mouse" }));
    flushSync();
    expect(bar.className).toBe(shown);
    vi.advanceTimersByTime(3000);
    vi.useRealTimers();
    await press("m");
    expect(bar.className).toBe(shown);
    playback.advance(video, 100);
  });

  it("offer speeds and captions as menus", async () => {
    const { box } = await open({ captions: [{ src: "/id.vtt", srclang: "id", label: "Indonesian" }], speeds: [1, 2] });
    const speed = box.querySelector<HTMLSelectElement>('select[aria-label="Speed"]')!;
    expect([...speed.options].map((o) => o.textContent)).toEqual(["1×", "2×"]);
    speed.value = "2";
    speed.dispatchEvent(new Event("change", { bubbles: true }));
    expect(player.rate).toBe(2);
  });

  it("draw the captions that the browser switches on after the page got them", async () => {
    const track = Object.assign(new EventTarget(), { kind: "captions", language: "en", label: "English", mode: "disabled", activeCues: [{ text: "Hello" }] });
    const list = Object.assign(new EventTarget(), { [Symbol.iterator]: () => [track][Symbol.iterator]() });
    replaceInBrowser(HTMLVideoElement.prototype, "textTracks", list);
    const { box } = await open();
    expect([track.mode, player.captionLanguage]).toEqual(["disabled", null]);
    track.mode = "showing";
    list.dispatchEvent(new Event("change"));
    await settle();
    expect([track.mode, player.captionLanguage, box.textContent!.includes("Hello")]).toEqual(["hidden", "en", true]);
    player.setCaptionLanguage(null);
    list.dispatchEvent(new Event("change"));
    expect(track.mode).toBe("disabled");
  });

  it("show what went wrong, and try again from the same place", async () => {
    const { playback, video, box } = await open({ labels: { retry: "Again" } });
    await player.play();
    playback.advance(video, 12_000);
    playback.fail(video, "decode");
    await settle();
    expect([player.error!.kind, player.isPlaying]).toEqual(["decode", false]);
    expect(box.querySelector("[role=alert]")!.textContent).toBe("This video cannot be played.Again");
    box.querySelector<HTMLElement>("[role=alert] button")!.click();
    await settle();
    await settle();
    expect([player.error, player.isPlaying, player.positionMs]).toEqual([null, true, 12_000]);
  });

  it("only give up after the last format", async () => {
    const { video } = await open({ src: undefined, sources: [{ src: "/a.webm" }, { src: "/a.mp4" }] });
    const [first, last] = video.querySelectorAll("source");
    first.dispatchEvent(new Event("error"));
    expect(player.error).toBeNull();
    last.dispatchEvent(new Event("error"));
    expect(player.error!.kind).toBe("unsupported");
  });

  it("make room for something at the end", async () => {
    const { playback, video, box, button } = await open({ endContent: () => Text("Up next") });
    await player.play();
    playback.advance(video, 60_000);
    await settle();
    expect(box.textContent).toContain("Up next");
    button("Play again")!.click();
    await settle();
    expect(box.textContent).not.toContain("Up next");
  });
});

describe("seek bar", () => {
  const drag = (el: HTMLElement, type: string, clientX: number, pointerType = "mouse") =>
    el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, clientX, pointerId: 1, isPrimary: true, button: 0, buttons: type === "pointerup" ? 0 : 1, pointerType }));

  it("goes where it is pressed or dragged to, and back when the page scrolls instead", async () => {
    const { slider, video } = await open();
    const bar = slider();
    Object.defineProperty(bar, "offsetWidth", { value: 200 });
    drag(bar, "pointerdown", 100);
    drag(bar, "pointerup", 100);
    expect(video.currentTime).toBe(30);
    drag(bar, "pointerdown", 100);
    drag(bar, "pointermove", 150);
    await settle();
    expect([video.currentTime, bar.textContent]).toEqual([30, "0:45"]);
    drag(bar, "pointerup", 150);
    expect(video.currentTime).toBe(45);
    drag(bar, "pointerdown", 20, "touch");
    drag(bar, "pointercancel", 20, "touch");
    await settle();
    expect([video.currentTime, bar.textContent]).toEqual([45, ""]);
  });

  it("works with the keyboard", async () => {
    const { slider, press, video } = await open();
    for (const [key, seconds] of [["ArrowRight", 5], ["PageUp", 11], ["ArrowLeft", 6], ["End", 60], ["Home", 0]] as const) {
      expect(await press(key, slider())).toBe(true);
      expect(video.currentTime).toBe(seconds);
    }
  });

  it("shows pictures from one large picture, or from a WebVTT file that is loaded when needed", async () => {
    const hover = async (bar: HTMLElement) => {
      Object.defineProperty(bar, "offsetWidth", { value: 200 });
      bar.dispatchEvent(new PointerEvent("pointerenter", { pointerType: "mouse" }));
      await settle();
      await settle();
      bar.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, clientX: 100, pointerType: "mouse" }));
      await settle();
    };
    const sprite = await open({ previews: { src: "/s.jpg", width: 160, height: 90, columns: 4, intervalMs: 5000 } });
    await hover(sprite.slider());
    expect(sprite.slider().innerHTML).toMatch(/s\.jpg.*-320px -90px/);
    cleanUp();
    const load = vi.fn(async () => new Response("WEBVTT\n\n00:00.000 --> 00:20.000\na.jpg#xywh=0,0,160,90\n\n00:20.000 --> 01:00.000\nb.jpg#xywh=160,0,160,90\n"));
    vi.stubGlobal("fetch", load);
    const vtt = await open({ previews: { vtt: "/thumbs/film.vtt" } });
    expect(load).not.toHaveBeenCalled();
    await hover(vtt.slider());
    expect(vtt.slider().innerHTML).toMatch(/\/thumbs\/b\.jpg.*-160px -?0px/);
    vi.unstubAllGlobals();
  });
});

describe("keyboard", () => {
  it("has the usual shortcuts", async () => {
    const { press, video } = await open();
    await press(" ");
    expect(player.isPlaying).toBe(true);
    await press("k");
    expect(player.isPlaying).toBe(false);
    await press("5");
    expect(video.currentTime).toBe(30);
    await press("l");
    expect(video.currentTime).toBe(40);
    await press("J");
    await press("ArrowLeft");
    expect(video.currentTime).toBe(25);
    await press("m");
    expect(player.isMuted).toBe(true);
    await press("m");
    await press("ArrowDown");
    expect(player.volume).toBeCloseTo(0.95);
  });

  it("leaves everything else to the page", async () => {
    const { press, button } = await open();
    expect(await press("k", document.body)).toBe(false);
    expect(await press(" ", button("Mute")!)).toBe(false);
    expect(await press("f", undefined, { metaKey: true })).toBe(false);
    expect(await press("x")).toBe(false);
    expect(await press("ArrowDown", document.querySelector("input[type=range]")!)).toBe(false);
    expect(await press("m", document.querySelector("select")!)).toBe(false);
    expect([player.isPlaying, player.isMuted]).toEqual([false, false]);
  });
});

describe("pointer on the picture", () => {
  const tap = async (video: HTMLElement, clientX: number, pointerType: string) => {
    const picture = video.nextElementSibling as HTMLElement;
    picture.getBoundingClientRect = () => ({ left: 0, width: 300 }) as DOMRect;
    picture.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType }));
    picture.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX }));
    await settle();
  };
  it("plays with a mouse click, and skips with a double tap", async () => {
    const { video, box } = await open();
    await tap(video, 150, "mouse");
    expect(player.isPlaying).toBe(true);
    player.seekTo(30_000);
    await tap(video, 280, "touch");
    expect([player.isPlaying, video.currentTime]).toEqual([true, 30]);
    await tap(video, 280, "touch");
    expect(video.currentTime).toBe(40);
    expect(box.textContent).toContain("+10");
    await tap(video, 10, "touch");
    await tap(video, 10, "touch");
    expect(video.currentTime).toBe(30);
  });
});

describe("full screen", () => {
  it("uses the whole player, or the player of the phone", async () => {
    const page = createFakeFullscreen();
    const { root, button, press } = await open();
    button("Full screen")!.click();
    await settle();
    expect(page.element).toBe(root);
    await press("f");
    expect(page.element).toBeNull();
    cleanUp();
    createFakeFullscreen({ supported: false });
    const phone = await open();
    phone.button("Full screen")!.click();
    await settle();
    expect(phone.button("Leave full screen")).not.toBeNull();
  });
});

describe("streams", () => {
  it("go to the adapter only where the browser cannot play them", async () => {
    const calls: string[] = [];
    let signal!: AbortSignal;
    let report!: (kind: "network") => void;
    const streamAdapter: VideoPlayerProps["streamAdapter"] = (_, src, context) => {
      calls.push(src);
      ({ signal, onError: report } = context);
    };
    const { video } = await open({ src: "/live.m3u8", streamAdapter });
    expect([calls, video.hasAttribute("src")]).toEqual([["/live.m3u8"], false]);
    report("network");
    expect(player.error!.kind).toBe("network");
    const first = signal;
    player.retry();
    await settle();
    expect([first.aborted, calls.length, player.error]).toEqual([true, 2, null]);
    leave();
    expect(signal.aborted).toBe(true);
    cleanUp();
    const safari = await open({ src: "/live.m3u8", streamAdapter }, {}, { canPlayType: () => true });
    expect([calls.length, safari.video.getAttribute("src")]).toEqual([2, "/live.m3u8"]);
    cleanUp();
    await open({ src: "/film.mp4", streamAdapter });
    expect(calls.length).toBe(2);
  });

  it("have no seek bar when they are live", async () => {
    const { box, slider } = await open({}, {}, { infoOf: () => ({ durationMs: Infinity }) });
    expect([player.isLive, player.durationMs, slider()]).toEqual([true, null, null]);
    expect(box.textContent).toContain("Live");
  });
});

describe("autoplay while visible", () => {
  let report!: (part: number) => void;
  beforeEach(() => {
    replaceInBrowser(globalThis, "IntersectionObserver", class {
      constructor(callback: (entries: unknown[]) => void) {
        const box = { width: 100, height: 100 };
        report = (part) => callback([{ boundingClientRect: box, intersectionRect: { width: 100, height: part * 100 }, rootBounds: { width: 500, height: 500 } }]);
      }
      observe() {}
      disconnect() {}
    });
  });

  it("plays without sound in view, and pauses out of view and in a hidden tab", async () => {
    const page = createFakePageVisibility();
    await open({ autoplayWhenVisible: true }, {}, { blocksSound: true });
    report(0.3);
    expect(player.isPlaying).toBe(false);
    report(0.8);
    await settle();
    expect([player.isPlaying, player.isMuted]).toEqual([true, true]);
    page.setVisible(false);
    expect(player.isPlaying).toBe(false);
    page.setVisible(true);
    await settle();
    expect(player.isPlaying).toBe(true);
    report(0);
    expect(player.isPlaying).toBe(false);
  });

  it("respects a pause until the video was out of view", async () => {
    const page = createFakePageVisibility();
    await open({ autoplayWhenVisible: { visiblePart: 0.5 } });
    report(1);
    await settle();
    player.pause();
    report(0.9);
    page.setVisible(false);
    page.setVisible(true);
    await settle();
    expect(player.isPlaying).toBe(false);
    report(0);
    report(1);
    await settle();
    expect(player.isPlaying).toBe(true);
  });

  it("does nothing for people who want less motion or less data", async () => {
    replaceInBrowser(window, "matchMedia", (query: string) => ({ matches: query.includes("reduced-motion"), addEventListener() {}, removeEventListener() {} }));
    await open({ autoplayWhenVisible: true });
    report(1);
    await settle();
    expect(player.isPlaying).toBe(false);
    cleanUp();
  });
});

describe("lock screen", () => {
  it("shows what plays and gives control, until the player leaves", async () => {
    const handlers = new Map<string, ((d: object) => void) | null>();
    const session = {
      metadata: null as { title: string } | null, playbackState: "none", setPositionState: vi.fn(),
      setActionHandler: (name: string, handler: (() => void) | null) => {
        if (name === "seekto") throw new TypeError("unknown");
        handlers.set(name, handler);
      },
    };
    replaceInBrowser(navigator, "mediaSession", session);
    replaceInBrowser(globalThis, "MediaMetadata", class { constructor(init: object) { Object.assign(this, init); } });
    await open({ mediaInfo: { title: "Film", artwork: [{ src: "/a.jpg" }] } });
    expect(session.metadata).toBeNull();
    await player.play();
    await settle();
    expect([session.metadata!.title, session.playbackState]).toEqual(["Film", "playing"]);
    expect(session.setPositionState).toHaveBeenLastCalledWith({ duration: 60, playbackRate: 1, position: 0 });
    handlers.get("seekforward")!({});
    expect(player.positionMs).toBe(10_000);
    handlers.get("pause")!({});
    await settle();
    expect([player.isPlaying, session.playbackState]).toEqual([false, "paused"]);
    leave();
    expect([session.metadata, handlers.get("play")]).toEqual([null, null]);
  });
});
