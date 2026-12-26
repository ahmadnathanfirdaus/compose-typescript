import { remember, mutableStateOf, Modifier, Element, Icon, type ModifierChain } from "../../framework.ts";
import { formatMediaTime, type PlayerState } from "../../video/index.ts";
import { Motion, Shapes, Typography } from "../theme/theme.ts";
import { Text } from "../text/text.ts";
import type { VideoPlayerLabels } from "./labels.ts";
import type { VideoPlayerLook } from "./look.ts";
import { MediaButton } from "../player/media-button.ts";
import { MediaIcons } from "../player/media-icons.ts";
import { MediaSelect } from "../player/media-select.ts";
import { SHADE } from "../player/on-picture.ts";
import { rememberPositionSeconds, SeekBar, SeekBarDefaults } from "../player/seek-bar.ts";
import { SpeedMenu } from "../player/speed-menu.ts";
import { VolumeControl } from "../player/volume-control.ts";
import { PreviewImage, rememberSeekPreviews, type SeekPreviews } from "./seek-previews.ts";

const FULLSCREEN = ["M4 9V4h5", "M15 4h5v5", "M20 15v5h-5", "M9 20H4v-5"];
const LEAVE_FULLSCREEN = ["M9 4v5H4", "M20 9h-5V4", "M15 20v-5h5", "M4 15h5v5"];
const PICTURE_IN_PICTURE = ["M3 5h18v14H3z", "M12.5 12.5h6v4.5h-6z"];
const CAPTIONS = ["M3 5h18v14H3z", "M10.5 10.5a2 2 0 1 0 0 3", "M17 10.5a2 2 0 1 0 0 3"];

const NO_CAPTIONS = "";

export interface ControlBarProps {
  player: PlayerState;
  labels: VideoPlayerLabels;
  isShown: boolean;
  durationMs?: number | null;
  speeds: readonly number[];
  previews?: SeekPreviews;
  fullscreen: { isActive: boolean; toggle: () => void } | null;
  look: VideoPlayerLook;
}

export const ControlBar = (p: ControlBarProps): void => {
  const { player, labels, isShown, fullscreen, look: { colors = {}, parts = {} } } = p;
  const { button } = parts;
  const fill = colors.indicator ?? SeekBarDefaults.onPicture.fill;
  const { captionTracks, captionLanguage } = player;
  Element("div", {
    modifier: Modifier.position("absolute", { left: 0, right: 0, bottom: 0 })
      .padding({ horizontal: 8, bottom: 4, top: 32 })
      .background(colors.controls ?? `linear-gradient(transparent, ${SHADE} 40%)`)
      // Only invisible, so Tab still gets here and brings them back.
      .alpha(isShown ? 1 : 0).css({ "pointer-events": isShown ? "auto" : "none" }).transition(`opacity ${Motion.medium}`).overrideWith(parts.controls),
  }, () => {
    if (!player.isLive) VideoSeekBar(p);
    Element("div", { modifier: Modifier.css({ display: "flex", "align-items": "center" }) }, () => {
      PlayButton({ player, labels, button });
      VolumeControl({ player, labels, button, look: { colors: { track: colors.track ?? SeekBarDefaults.onPicture.track, indicator: fill, thumb: colors.thumb } } });
      if (player.isLive) Text(labels.live, { style: Typography.labelSmall, modifier: Modifier.padding({ horizontal: 8 }).overrideWith(parts.time) });
      else TimeText({ player, durationMs: p.durationMs, modifier: parts.time });
      Element("div", { modifier: Modifier.weight() });
      if (captionTracks.length) {
        MediaSelect({
          modifier: button, label: labels.captions, value: captionLanguage ?? NO_CAPTIONS,
          options: [{ value: NO_CAPTIONS, label: labels.captionsOff }, ...captionTracks.map((t) => ({ value: t.language, label: t.label }))],
          onChange: (value) => player.setCaptionLanguage(value || null),
        }, () => {
          Icon(CAPTIONS);
          // Not by color alone: a line below shows that they are on.
          if (captionLanguage !== null) Element("span", { modifier: Modifier.position("absolute", { bottom: 6 }).width(18).height(2).background("currentColor") });
        });
      }
      if (p.speeds.length) Element("div", { attrs: { "data-k-media-extra": "" } }, () => SpeedMenu({ player, speeds: p.speeds, label: labels.speed, button }));
      if (player.canUsePictureInPicture) {
        Element("div", { attrs: { "data-k-media-wide": "" } }, () => {
          MediaButton({
            label: player.isPictureInPicture ? labels.exitPictureInPicture : labels.pictureInPicture, onClick: player.togglePictureInPicture, modifier: button,
          }, () => Icon(PICTURE_IN_PICTURE));
        });
      }
      if (fullscreen) {
        MediaButton({ label: fullscreen.isActive ? labels.exitFullscreen : labels.fullscreen, onClick: fullscreen.toggle, modifier: button }, () =>
          Icon(fullscreen.isActive ? LEAVE_FULLSCREEN : FULLSCREEN));
      }
    });
  });
};

const PlayButton = ({ player, labels, button }: { player: PlayerState; labels: VideoPlayerLabels; button?: ModifierChain }): void => {
  const { isPlaying, hasEnded } = player;
  MediaButton({ label: isPlaying ? labels.pause : hasEnded ? labels.replay : labels.play, onClick: player.togglePlaying, modifier: button }, () =>
    (isPlaying ? MediaIcons.pause() : hasEnded ? MediaIcons.replay() : MediaIcons.play()));
};

const TimeText = ({ player, durationMs, modifier }: { player: PlayerState; durationMs?: number | null; modifier?: ModifierChain }): void => {
  const position = formatMediaTime(rememberPositionSeconds(player) * 1000);
  Text(`${position} / ${formatMediaTime(player.durationMs ?? durationMs ?? null)}`, {
    style: Typography.labelSmall, modifier: Modifier.css({ "font-variant-numeric": "tabular-nums", "white-space": "nowrap" }).padding({ horizontal: 4 }).overrideWith(modifier),
  });
};

const VideoSeekBar = ({ player, labels, durationMs, previews, look: { colors = {}, parts } }: ControlBarProps): void => {
  const isPointed = remember(() => mutableStateOf(false));
  const pictureAt = rememberSeekPreviews(previews, isPointed.value);
  SeekBar({
    player, durationMs, label: labels.seek, positionText: labels.position, colors: { ...SeekBarDefaults.onPicture, ...(colors.track && { track: colors.track }), ...(colors.indicator && { fill: colors.indicator }), thumb: colors.thumb },
    // The bar is a little inside the player, so the dot is not cut off at the ends.
    modifier: Modifier.margin({ horizontal: 12 }).on("pointerenter", () => (isPointed.value = true)).on("focus", () => (isPointed.value = true)).overrideWith(parts?.seekBar),
    pointContent: (positionMs) => {
      const picture = pictureAt(positionMs);
      Element("div", { modifier: Modifier.css({ display: "flex", "flex-direction": "column", "align-items": "center", gap: "4px" }) }, () => {
        if (picture) PreviewImage(picture);
        Text(formatMediaTime(positionMs), {
          style: Typography.labelSmall,
          modifier: Modifier.padding({ horizontal: 6, vertical: 2 }).borderRadius(Shapes.extraSmall).background(SHADE).css({ "font-variant-numeric": "tabular-nums" }),
        });
      });
    },
  });
};
