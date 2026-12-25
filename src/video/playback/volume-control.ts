import { Modifier } from "../../style/modifier.ts";
import { Element } from "../../ui/element.ts";
import { MediaButton } from "./media-button.ts";
import { MediaIcons } from "./media-icons.ts";
import type { PlaybackState } from "./playback-state.ts";

export interface VolumeLabels {
  mute: string;
  unmute: string;
  volume: string;
}
export const VolumeControl = (p: { player: PlaybackState; labels: VolumeLabels }): void => {
  const { player, labels } = p;
  const isSilent = player.isMuted || player.volume === 0;
  MediaButton({
    label: isSilent ? labels.unmute : labels.mute,
    // Turned down to zero and muted look the same, so the button has to help in both cases.
    onClick: () => (isSilent ? player.setVolume(player.volume || 1) : player.setMuted(true)),
  }, isSilent ? MediaIcons.muted : MediaIcons.volume);
  if (!player.canSetVolume) return;
  // Narrow players only have room for the button; see player-css.ts.
  Element("div", { attrs: { "data-k-media-wide": "" } }, () => {
    Element("input", {
      value: String(isSilent ? 0 : Math.round(player.volume * 100)),
      modifier: Modifier.css({ "accent-color": "currentColor", cursor: "pointer", display: "block" }).width(72).height(44),
      attrs: { type: "range", min: 0, max: 100, step: 5, "aria-label": labels.volume },
      on: { input: (e) => player.setVolume(Number(e.currentTarget.value) / 100) },
    });
  });
};
