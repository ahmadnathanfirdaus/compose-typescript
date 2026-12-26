import { BasicSlider, Modifier, Element, type ModifierChain } from "../../framework.ts";
import type { PlaybackState } from "../../video/index.ts";
import { sliderPlace, sliderSlots, sliderThumb, type SliderLook } from "../form/slider-parts.ts";
import { MediaButton } from "./media-button.ts";
import { MediaIcons } from "./media-icons.ts";

export interface VolumeLabels {
  mute: string;
  unmute: string;
  volume: string;
}
export interface VolumeControlProps {
  player: PlaybackState;
  labels: VolumeLabels;
  button?: ModifierChain;
  look?: SliderLook;
}
export const VolumeControl = ({ player, labels, button, look = {} }: VolumeControlProps): void => {
  const isSilent = player.isMuted || player.volume === 0;
  MediaButton({
    label: isSilent ? labels.unmute : labels.mute, modifier: button,
    // Turned down to zero and muted look the same, so the button has to help in both cases.
    onClick: () => (isSilent ? player.setVolume(player.volume || 1) : player.setMuted(true)),
  }, isSilent ? MediaIcons.muted : MediaIcons.volume);
  if (!player.canSetVolume) return;
  // Narrow players only have room for the button; see player-css.ts.
  Element("div", { modifier: Modifier.margin({ horizontal: 6 }), attrs: { "data-k-media-wide": "" } }, () => {
    BasicSlider({
      value: isSilent ? 0 : Math.round(player.volume * 100), min: 0, max: 100, step: 5, contentDescription: labels.volume,
      onValueChange: (value) => player.setVolume(value / 100), modifier: sliderPlace(true).width(80), ...sliderSlots(look), thumb: ({ isDragging }) => sliderThumb(look, isDragging),
    });
  });
};
