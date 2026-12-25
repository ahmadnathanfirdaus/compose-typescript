import type { PlaybackErrorKind } from "./playback/playback-error.ts";

/** Every word of the player, so an app can give them in the language of the page. */
export interface VideoPlayerLabels {
  play: string;
  pause: string;
  replay: string;
  seek: string;
  /** Both already formatted, e.g. "1:05" and "3:20". */
  position: (position: string, duration: string) => string;
  mute: string;
  unmute: string;
  volume: string;
  speed: string;
  captions: string;
  captionsOff: string;
  pictureInPicture: string;
  exitPictureInPicture: string;
  fullscreen: string;
  exitFullscreen: string;
  loading: string;
  live: string;
  retry: string;
  error: Record<PlaybackErrorKind, string>;
}

const cannotPlay = "This video cannot be played.";
export const VideoPlayerDefaults: { readonly labels: VideoPlayerLabels } = {
  labels: {
    play: "Play", pause: "Pause", replay: "Play again", seek: "Position", position: (position, duration) => `${position} of ${duration}`,
    mute: "Mute", unmute: "Unmute", volume: "Volume", speed: "Speed", captions: "Captions", captionsOff: "Off",
    pictureInPicture: "Picture in picture", exitPictureInPicture: "Leave picture in picture", fullscreen: "Full screen",
    exitFullscreen: "Leave full screen", loading: "Loading", live: "Live", retry: "Try again",
    error: { network: "The connection was lost.", decode: cannotPlay, unsupported: cannotPlay, unknown: cannotPlay },
  },
};
