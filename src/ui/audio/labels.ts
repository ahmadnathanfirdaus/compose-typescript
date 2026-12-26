import type { RepeatMode } from "../../audio/index.ts";

/** Every word of the player, so an app can give them in the language of the page. */
export interface AudioPlayerLabels {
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
  next: string;
  previous: string;
  shuffle: string;
  /** Says what is on now. */
  repeat: Record<RepeatMode, string>;
  error: string;
  retry: string;
}
export const AudioPlayerDefaults: { readonly labels: AudioPlayerLabels } = {
  labels: {
    play: "Play", pause: "Pause", replay: "Play again", seek: "Position", position: (position, duration) => `${position} of ${duration}`,
    mute: "Mute", unmute: "Unmute", volume: "Volume", speed: "Speed", next: "Next", previous: "Previous", shuffle: "Shuffle",
    repeat: { off: "Repeat: off", all: "Repeat: all", one: "Repeat: this one" }, error: "This audio cannot be played.", retry: "Try again",
  },
};
