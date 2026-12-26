import type { Look } from "../look/customize.ts";

/** `container` is behind the picture, `controls` behind the buttons at the bottom, and `indicator` the part that was played. */
export type VideoPlayerColors = "container" | "content" | "controls" | "track" | "indicator" | "thumb";
/** `button` is every small button, `playButton` the large one in the middle, and `caption` one line of the captions. */
export type VideoPlayerParts = "controls" | "button" | "playButton" | "seekBar" | "time" | "caption" | "error";
/** What lies on the picture always has the dark colors of the theme. */
export interface VideoPlayerLook extends Pick<Look<VideoPlayerColors, VideoPlayerParts>, "shape" | "textStyle" | "colors" | "parts"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { videoPlayer: VideoPlayerLook }
}
