import { prefersReducedMotion } from "../animation/reduced-motion.ts";
import { followVisibility } from "../device/page-visibility.ts";
import { DisposableEffect } from "../runtime/effects.ts";
import type { PlayerState } from "./player-state.ts";

export interface AutoplayWhenVisibleProps {
  player: PlayerState;
  /** How much of the video has to be in view, 0..1. A video taller than the screen counts by the screen. Default: 0.6 */
  visiblePart?: number;
  enabled?: boolean;
}

const wantsLessData = (): boolean =>
  Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) ||
  (typeof matchMedia === "function" && matchMedia("(prefers-reduced-data: reduce)").matches);

const STEPS = Array.from({ length: 21 }, (_, i) => i / 20);
const partInView = ({ boundingClientRect: box, intersectionRect: seen, rootBounds }: IntersectionObserverEntry): number => {
  const possible = Math.min(box.height, rootBounds?.height ?? Infinity) * Math.min(box.width, rootBounds?.width ?? Infinity);
  return possible ? (seen.height * seen.width) / possible : 0;
};

/**
 * Plays a video without sound while it is in view, and pauses it off screen and in a hidden tab. Does nothing for
 * people who asked for less motion or less data. Pausing it yourself lasts until it has left the screen.
 */
export const AutoplayWhenVisible = ({ player, visiblePart = 0.6, enabled = true }: AutoplayWhenVisibleProps): void => {
  const { element } = player;
  DisposableEffect(player, element, enabled, visiblePart, () => {
    const video = player.element;
    if (!enabled || !video || typeof IntersectionObserver === "undefined") return;
    let [isInView, isTabVisible, mayPlay, hasStarted] = [false, true, true, false];

    const update = () => {
      if (isInView && isTabVisible) {
        if (!mayPlay || player.isPlaying || player.hasEnded || prefersReducedMotion() || wantsLessData()) return;
        // Only the first time: whoever turned the sound on keeps it.
        if (!hasStarted) player.setMuted(true);
        hasStarted = true;
        mayPlay = false;
        void player.play();
      } else if (player.isPlaying) {
        mayPlay = true;
        player.pause();
      }
    };
    const observer = new IntersectionObserver((entries) => {
      isInView = partInView(entries.at(-1)!) >= visiblePart;
      // Out of view, a pause by the person is forgotten; in a hidden tab it is not.
      if (!isInView) mayPlay = true;
      update();
    }, { threshold: STEPS });
    observer.observe(video);
    const leave = followVisibility((visible) => {
      isTabVisible = visible;
      update();
    });
    return () => {
      observer.disconnect();
      leave();
    };
  });
};
