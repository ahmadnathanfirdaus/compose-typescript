import { DisposableEffect } from "../../runtime/effects.ts";
import { rememberUpdatedState } from "../../runtime/remember.ts";
import type { PlaybackState } from "./playback-state.ts";
import { SEEK_STEP_MILLIS } from "./seekable.ts";

/** What the lock screen, the keyboard's media keys, and the headphones show and control. */
export interface MediaInfo {
  title: string;
  artist?: string;
  album?: string;
  /** Square pictures work best, at least 256px. */
  artwork?: readonly { src: string; sizes?: string; type?: string }[];
}
export interface MediaSessionProps {
  player: PlaybackState;
  /** Nothing is shown without it, which is right for short clips. */
  info?: MediaInfo;
  onNext?: () => void;
  onPrevious?: () => void;
}

/** The browser has one session per page. It belongs to the player that started last. */
let owner: object | null = null;

const setHandler = (action: MediaSessionAction, handler: MediaSessionActionHandler | null): void => {
  try {
    navigator.mediaSession.setActionHandler(action, handler);
  } catch {
    // This browser does not know the action.
  }
};
const ACTIONS: MediaSessionAction[] = ["play", "pause", "seekto", "seekbackward", "seekforward", "nexttrack", "previoustrack"];

/** Lock screen controls for a player. Shows nothing on the page. */
export const MediaSessionControls = (p: MediaSessionProps): void => {
  const { player, info } = p;
  const latest = rememberUpdatedState(p);
  const { isPlaying } = player;
  const [hasNext, hasPrevious] = [Boolean(p.onNext), Boolean(p.onPrevious)];
  const infoKey = info && JSON.stringify(info);

  DisposableEffect(player, () => () => {
    if (owner !== player) return;
    owner = null;
    navigator.mediaSession.metadata = null;
    navigator.mediaSession.playbackState = "none";
    for (const action of ACTIONS) setHandler(action, null);
  });

  DisposableEffect(player, isPlaying, infoKey, hasNext, hasPrevious, () => {
    if (!("mediaSession" in navigator) || !info) return;
    // After a pause it keeps its place, so the lock screen can start it again.
    if (isPlaying) owner = player;
    if (owner !== player) return;
    const { mediaSession } = navigator;
    if (typeof MediaMetadata !== "undefined") {
      const artwork = info.artwork?.map((a) => ({ ...a, src: new URL(a.src, document.baseURI).href }));
      mediaSession.metadata = new MediaMetadata({ ...info, artwork });
    }
    mediaSession.playbackState = isPlaying ? "playing" : "paused";
    const step = (offset?: number) => (offset ? offset * 1000 : SEEK_STEP_MILLIS * 2);
    setHandler("play", () => void player.play());
    setHandler("pause", player.pause);
    setHandler("seekto", ({ seekTime }) => seekTime !== undefined && player.seekTo(seekTime * 1000));
    setHandler("seekbackward", ({ seekOffset }) => player.seekBy(-step(seekOffset)));
    setHandler("seekforward", ({ seekOffset }) => player.seekBy(step(seekOffset)));
    setHandler("nexttrack", hasNext ? () => latest.value.onNext?.() : null);
    setHandler("previoustrack", hasPrevious ? () => latest.value.onPrevious?.() : null);
  });

  const { durationMs, rate, jumps } = player;
  DisposableEffect(player, isPlaying, durationMs, rate, jumps, () => {
    if (owner !== player || durationMs === null) return;
    // Between two of these the system counts on by itself.
    const position = Math.min(player.positionMs, durationMs) / 1000;
    navigator.mediaSession.setPositionState?.({ duration: durationMs / 1000, playbackRate: rate, position });
  });
};
