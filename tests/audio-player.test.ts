import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mutableStateOf, renderToString } from "../src/framework.ts";
import {
  computeWaveform, rememberAudioPlayerState, rememberPlaylistState, rememberSoundEffects, type AudioPlayerState, type AudioTrack,
  type PlaylistOptions, type PlaylistState, type SoundEffectsState,
} from "../src/audio/index.ts";
import { AudioPlayer, WaveformBar, type AudioPlayerProps } from "../src/ui/audio/index.ts";
import { resampleLevels, waveformOfLevels } from "../src/audio/waveform.ts";
import { createFakeAudioDecoder, createFakePlayback, createFakeSoundOutput } from "../src/audio/testing.ts";
import { replaceInBrowser } from "../src/device/testing.ts";
import { cleanUp, leave, settle, show } from "./device-screen.ts";

let player!: AudioPlayerState;
let playlist!: PlaylistState;
beforeEach(() => localStorage.clear());
afterEach(cleanUp);

const open = async (props: Partial<AudioPlayerProps> = {}) => {
  const playback = createFakePlayback({ infoOf: () => ({ durationMs: 10_000, width: 0, height: 0 }) });
  const box = await show(() => {
    player = rememberAudioPlayerState();
    AudioPlayer({ player, src: "/message.m4a", contentDescription: "Voice message", ...props });
  });
  return { playback, box, audio: box.querySelector("audio")!, button: (name: string) => box.querySelector<HTMLButtonElement>(`button[aria-label="${name}"]`) };
};
const TRACKS: AudioTrack[] = ["a", "b", "c"].map((id) => ({ id, src: `/${id}.mp3`, title: `Song ${id}`, artist: "Sari", durationMs: 10_000 }));

describe("AudioPlayer", () => {
  it("exports the controls of the browser, and loads nothing when the length is known", () => {
    const { html } = renderToString(() => AudioPlayer({ src: "/message.m4a", durationMs: 9000, contentDescription: "Voice message", variant: "compact" }));
    expect(html).toMatch(/<audio [^>]*src="\/message.m4a"[^>]* controls[^>]*preload="none"[^>]*aria-label="Voice message"/);
    expect(html).not.toContain("<button");
  });

  it("shows the length first, and the position once it plays", async () => {
    const { playback, box, audio, button } = await open({ variant: "compact", durationMs: 9000, waveform: [0, 0.5, 1] });
    expect([box.textContent, audio.controls]).toEqual(["0:091×", false]);
    button("Play")!.click();
    await settle();
    await settle();
    playback.advance(audio, 3200);
    await settle();
    expect(box.textContent).toBe("0:031×");
    button("Speed: 1×")!.click();
    await settle();
    expect([player.rate, audio.playbackRate, button("Speed: 1.5×") !== null]).toEqual([1.5, 1.5, true]);
  });

  it("offers another try after an error", async () => {
    const { playback, box, audio, button } = await open({ labels: { error: "Failed", retry: "Again" } });
    playback.fail(audio, "network");
    await settle();
    expect(box.querySelector("[role=alert]")!.textContent).toBe("Failed");
    button("Again")!.click();
    await settle();
    await settle();
    expect([player.error, player.isPlaying]).toEqual([null, true]);
  });

  it("does not need video code", async () => {
    const { readdir, readFile } = await import("node:fs/promises");
    const folder = `${import.meta.dirname}/../src/audio`;
    for (const file of await readdir(folder)) {
      const code = await readFile(`${folder}/${file}`, "utf8");
      for (const [, from] of code.matchAll(/from "(\.\.\/video\/[^"]+)"/g)) expect(from).toMatch(/^\.\.\/video\/playback\//);
    }
  });
});

describe("playlist", () => {
  const withPlaylist = async (options?: PlaylistOptions, tracks = mutableStateOf(TRACKS)) => {
    const playback = createFakePlayback({ infoOf: () => ({ durationMs: 10_000 }) });
    const box = await show(() => {
      player = rememberAudioPlayerState();
      playlist = rememberPlaylistState(tracks.value, options);
      AudioPlayer({ player, playlist, contentDescription: "Music" });
    });
    const audio = box.querySelector("audio")!;
    const finishTrack = async () => {
      playback.advance(audio, 10_000);
      for (let i = 0; i < 4; i++) await settle();
    };
    return { playback, box, audio, finishTrack, button: (name: string) => box.querySelector<HTMLButtonElement>(`button[aria-label="${name}"]`)! };
  };

  it("goes on by itself until the end", async () => {
    const { box, audio, finishTrack, button } = await withPlaylist();
    expect(box.textContent).toContain("Song aSari");
    await player.play();
    await finishTrack();
    expect([playlist.current!.id, audio.getAttribute("src"), player.isPlaying, player.positionMs]).toEqual(["b", "/b.mp3", true, 0]);
    await finishTrack();
    await finishTrack();
    expect([playlist.current!.id, player.hasEnded, playlist.hasNext, button("Next").disabled]).toEqual(["c", true, false, true]);
  });

  it("repeats all or one", async () => {
    const { finishTrack, button } = await withPlaylist({ startIndex: 2, repeat: "all" });
    await player.play();
    await finishTrack();
    expect([playlist.current!.id, player.isPlaying]).toEqual(["a", true]);
    button("Repeat: all").click();
    await settle();
    await finishTrack();
    expect([playlist.repeat, playlist.current!.id, player.isPlaying, player.positionMs]).toEqual(["one", "a", true, 0]);
    button("Repeat: this one").click();
    expect(playlist.repeat).toBe("off");
  });

  it("goes back to the start of a track before going to the previous one", async () => {
    const { playback, audio, button } = await withPlaylist({ startIndex: 1 });
    await player.play();
    playback.advance(audio, 5000);
    button("Previous").click();
    await settle();
    expect([playlist.current!.id, player.positionMs]).toEqual(["b", 0]);
    button("Previous").click();
    await settle();
    await settle();
    expect([playlist.current!.id, player.isPlaying]).toEqual(["a", true]);
  });

  it("shuffles every track once, starting with the current one", async () => {
    await withPlaylist({ startIndex: 1 });
    playlist.setShuffled(true);
    const heard = [playlist.current!.id];
    while (playlist.next()) heard.push(playlist.current!.id);
    expect(heard[0]).toBe("b");
    expect([...heard].sort()).toEqual(["a", "b", "c"]);
    playlist.setShuffled(false);
    playlist.select("a");
    expect([playlist.next(), playlist.current!.id]).toEqual([true, "b"]);
  });

  it("keeps the current track when the list changes", async () => {
    const tracks = mutableStateOf(TRACKS);
    await withPlaylist({ startIndex: 2 }, tracks);
    tracks.value = [TRACKS[2], TRACKS[0]];
    await settle();
    expect([playlist.current!.id, playlist.hasPrevious, playlist.hasNext]).toEqual(["c", false, true]);
    tracks.value = [TRACKS[1]];
    await settle();
    expect(playlist.current!.id).toBe("b");
    tracks.value = [];
    await settle();
    expect(playlist.current).toBeNull();
  });
});

describe("waveform", () => {
  it("measures each part, with the loudest at 1", async () => {
    createFakeAudioDecoder([0.1, -0.1, 0.5, -0.5, 0.25, 0.25, 0, 0]);
    expect(await computeWaveform(new Blob(["x"]), { bars: 4 })).toEqual([0.2, 1, 0.5, 0]);
    expect(await computeWaveform(new Blob(["x"]))).toHaveLength(60);
    createFakeAudioDecoder([0, 0]);
    expect(await computeWaveform(new Blob(["x"]), { bars: 2 })).toEqual([0, 0]);
    createFakeAudioDecoder("unreadable");
    await expect(computeWaveform(new Blob(["x"]))).rejects.toThrow();
  });
  it("fits any number of measured levels", () => {
    expect(resampleLevels([1, 3, 5, 7], 2)).toEqual([2, 6]);
    expect(resampleLevels([1, 2], 4)).toEqual([1, 1, 2, 2]);
    expect(waveformOfLevels([], 4)).toEqual([]);
  });

  it("is also a seek bar", async () => {
    const playback = createFakePlayback({ infoOf: () => ({ durationMs: 10_000 }) });
    const box = await show(() => {
      player = rememberAudioPlayerState();
      AudioPlayer({ player, src: "/a.mp3", contentDescription: "Song", controls: false } as AudioPlayerProps);
      WaveformBar({ player, peaks: [0.2, 1], label: "Place", positionText: (at, of) => `${at} out of ${of}` });
    });
    await playback.load(box.querySelector("audio")!);
    await settle();
    const bar = box.querySelector<HTMLElement>('[aria-label="Place"]')!;
    expect(bar.querySelector("path")!.getAttribute("d")).toMatch(/^M2 .+M6 .+/);
    bar.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true }));
    await settle();
    await settle();
    expect([player.positionMs, bar.getAttribute("aria-valuetext")]).toEqual([5000, "0:05 out of 0:10"]);
    expect(bar.innerHTML).toContain("inset(0 50% 0 0)");
  });
});

describe("rememberSoundEffects", () => {
  let sounds!: SoundEffectsState<"sent" | "gone">;
  const load = async () => {
    replaceInBrowser(globalThis, "fetch", async (src: string) => new Response("x", { status: src === "/gone.mp3" ? 404 : 200 }));
    createFakeAudioDecoder();
    await show(() => { sounds = rememberSoundEffects({ sent: "/sent.mp3", gone: "/gone.mp3" }); });
    await settle();
    await vi.waitFor(() => expect(sounds.isReady).toBe(true));
  };

  it("is silent until the first click, and then plays at once", async () => {
    const output = createFakeSoundOutput();
    await load();
    sounds.play("sent");
    expect([output.state, output.played]).toEqual(["none", []]);
    document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    await settle();
    sounds.play("sent", { volume: 0.5, rate: 2 });
    sounds.setVolume(0.5);
    sounds.play("sent", { volume: 0.5 });
    expect(output.played).toEqual([{ volume: 0.5, rate: 2 }, { volume: 0.25, rate: 1 }]);
    leave();
    expect(output.state).toBe("closed");
  });

  it("stays quiet when it is off, missing, or not supported", async () => {
    const output = createFakeSoundOutput();
    await load();
    document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    sounds.play("gone");
    sounds.setEnabled(false);
    sounds.play("sent");
    expect(output.played).toEqual([]);
    leave();
    replaceInBrowser(globalThis, "AudioContext", undefined);
    replaceInBrowser(globalThis, "OfflineAudioContext", undefined);
    await show(() => { sounds = rememberSoundEffects({ sent: "/sent.mp3", gone: "/gone.mp3" }); });
    document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    await settle();
    expect(() => sounds.play("sent")).not.toThrow();
  });
});
