import { SEEK_STEP_MILLIS } from "./playback/seekable.ts";
import type { PlayerState } from "./player-state.ts";

/** How far J, L, and a double tap go. */
export const SKIP_MILLIS = 10_000;
const VOLUME_STEP = 0.05;

export interface ShortcutTarget {
  player: PlayerState;
  toggleFullscreen: () => void;
}

/** Things that use these keys themselves. */
const USES_ARROWS = "input,select,textarea,[contenteditable],[role=slider],[role=menu]";
const USES_SPACE = `button,a,summary,${USES_ARROWS}`;

/**
 * Only for keys pressed inside the player, so the rest of the page keeps its own. true when the key was used.
 * Letters go by what is printed on the key, whatever the layout.
 */
export const handleShortcut = (e: KeyboardEvent, { player, toggleFullscreen }: ShortcutTarget): boolean => {
  if (e.type !== "keydown" || e.ctrlKey || e.altKey || e.metaKey) return false;
  const target = e.target as Element;
  const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (key === " ") {
    if (target.closest(USES_SPACE)) return false;
    if (!e.repeat) player.togglePlaying();
    return true;
  }
  // Lists jump to an entry by its first letter, and range inputs use the arrows.
  if (target.closest(key.startsWith("Arrow") || key === "Home" || key === "End" ? USES_ARROWS : "select,textarea,[contenteditable]")) return false;

  const { durationMs } = player;
  // Turning something on and off as long as a key is held helps nobody.
  const once = (action: () => void) => () => { if (!e.repeat) action(); };
  const actions: Record<string, () => void> = {
    k: once(player.togglePlaying), m: once(player.toggleMuted), f: once(toggleFullscreen), c: once(player.toggleCaptions),
    j: () => player.seekBy(-SKIP_MILLIS), l: () => player.seekBy(SKIP_MILLIS),
    ArrowLeft: () => player.seekBy(-SEEK_STEP_MILLIS), ArrowRight: () => player.seekBy(SEEK_STEP_MILLIS),
    ArrowUp: () => player.setVolume(player.volume + VOLUME_STEP), ArrowDown: () => player.setVolume(player.volume - VOLUME_STEP),
    Home: () => player.seekTo(0),
  };
  if (durationMs !== null) {
    actions.End = () => player.seekTo(durationMs);
    if (/^\d$/.test(key)) actions[key] = () => player.seekTo((durationMs * Number(key)) / 10);
  }
  // hasOwn: a key called "constructor" does not exist, but better safe than sorry.
  if (!Object.hasOwn(actions, key)) return false;
  actions[key]();
  return true;
};
