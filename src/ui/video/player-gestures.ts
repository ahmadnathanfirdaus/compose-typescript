import type { PlayerState } from "../../video/index.ts";
import type { ControlsVisibility } from "./controls-visibility.ts";
import { SKIP_MILLIS } from "./player-shortcuts.ts";

const DOUBLE_TAP_MILLIS = 320;

export interface PictureGestures {
  player: PlayerState;
  visibility: ControlsVisibility;
  /** Whether the controls are on screen now. */
  isShown: boolean;
  toggleFullscreen: () => void;
  /** Feedback for a skip, in ms: negative is back. */
  onSkip: (deltaMs: number) => void;
}

/**
 * A mouse plays and pauses with a click, and a double click fills the screen. A finger shows and hides the controls,
 * and a double tap on the left or right side skips; every further tap skips again.
 */
export const startPictureGestures = (el: HTMLElement, read: () => PictureGestures): (() => void) => {
  const controller = new AbortController();
  const { signal } = controller;
  // Not every browser tells in the click itself whether it was a finger.
  let pointer = "mouse";
  let last = { time: -Infinity, side: 0 };

  const onTap = (e: MouseEvent) => {
    const { player, visibility, isShown, onSkip } = read();
    const box = el.getBoundingClientRect();
    const x = (e.clientX - box.left) / (box.width || 1);
    const side = x < 0.35 ? -1 : x > 0.65 ? 1 : 0;
    const isDouble = side !== 0 && side === last.side && e.timeStamp - last.time < DOUBLE_TAP_MILLIS;
    if (isDouble) {
      player.seekBy(side * SKIP_MILLIS);
      onSkip(side * SKIP_MILLIS);
    } else if (isShown && player.isPlaying) {
      visibility.sleep();
    } else {
      visibility.wake();
    }
    last = { time: e.timeStamp, side };
  };

  el.addEventListener("pointerdown", (e) => (pointer = e.pointerType || "mouse"), { signal });
  el.addEventListener("click", (e) => {
    if (pointer === "touch") onTap(e);
    else read().player.togglePlaying();
  }, { signal });
  el.addEventListener("dblclick", () => {
    if (pointer !== "touch") read().toggleFullscreen();
  }, { signal });
  return () => controller.abort();
};
