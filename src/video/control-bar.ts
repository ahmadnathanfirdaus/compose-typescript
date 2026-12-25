import { remember } from "../runtime/remember.ts";
import { mutableStateOf } from "../runtime/state.ts";
import { Modifier } from "../style/modifier.ts";
import { Motion, Shapes } from "../style/theme.ts";
import { Element } from "../ui/element.ts";
import { Icon } from "../ui/media/media.ts";
import { Text } from "../ui/text/text.ts";
import type { VideoPlayerLabels } from "./labels.ts";
import { MediaButton } from "./playback/media-button.ts";
import { MediaIcons } from "./playback/media-icons.ts";
import { MediaSelect } from "./playback/media-select.ts";
import { formatMediaTime } from "./playback/media-time.ts";
import { rememberPositionSeconds, SeekBar, type SeekBarColors } from "./playback/seek-bar.ts";
import { SpeedMenu } from "./playback/speed-menu.ts";
import { VolumeControl } from "./playback/volume-control.ts";
import type { PlayerState } from "./player-state.ts";
import { PreviewImage, rememberSeekPreviews, type SeekPreviews } from "./seek-previews.ts";

const FULLSCREEN = ["M4 9V4h5", "M15 4h5v5", "M20 15v5h-5", "M9 20H4v-5"];
const LEAVE_FULLSCREEN = ["M9 4v5H4", "M20 9h-5V4", "M15 20v-5h5", "M4 15h5v5"];
const PICTURE_IN_PICTURE = ["M3 5h18v14H3z", "M12.5 12.5h6v4.5h-6z"];
const CAPTIONS = ["M3 5h18v14H3z", "M10.5 10.5a2 2 0 1 0 0 3", "M17 10.5a2 2 0 1 0 0 3"];

const ON_PICTURE: SeekBarColors = { track: "rgb(255 255 255 / 0.3)", buffered: "rgb(255 255 255 / 0.4)", fill: "#fff" };
const NO_CAPTIONS = "";

export interface ControlBarProps {
  player: PlayerState;
  labels: VideoPlayerLabels;
  isShown: boolean;
  durationMs?: number | null;
  speeds: readonly number[];
  previews?: SeekPreviews;
  fullscreen: { isActive: boolean; toggle: () => void } | null;
}

export const ControlBar = (p: ControlBarProps): void => {
  const { player, labels, isShown, fullscreen } = p;
  const { captionTracks, captionLanguage } = player;
  Element("div", {
    modifier: Modifier.position("absolute", { left: 0, right: 0, bottom: 0 })
      .padding({ horizontal: 8, bottom: 4, top: 32 })
      .background("linear-gradient(transparent, rgb(0 0 0 / 0.75))")
      // Only invisible, so Tab still gets here and brings them back.
      .alpha(isShown ? 1 : 0).css({ "pointer-events": isShown ? "auto" : "none" }).transition(`opacity ${Motion.medium}`),
  }, () => {
    if (!player.isLive) VideoSeekBar(p);
    Element("div", { modifier: Modifier.css({ display: "flex", "align-items": "center" }) }, () => {
      PlayButton({ player, labels });
      VolumeControl({ player, labels });
      if (player.isLive) Text(labels.live, { fontWeight: 600, fontSize: "0.8125rem", modifier: Modifier.padding({ horizontal: 8 }) });
      else TimeText({ player, durationMs: p.durationMs });
      Element("div", { modifier: Modifier.weight() });
      if (captionTracks.length) {
        MediaSelect({
          label: labels.captions, value: captionLanguage ?? NO_CAPTIONS,
          options: [{ value: NO_CAPTIONS, label: labels.captionsOff }, ...captionTracks.map((t) => ({ value: t.language, label: t.label }))],
          onChange: (value) => player.setCaptionLanguage(value || null),
        }, () => {
          Icon(CAPTIONS);
          // Not by color alone: a line below shows that they are on.
          if (captionLanguage !== null) Element("span", { modifier: Modifier.position("absolute", { bottom: 6 }).width(18).height(2).background("currentColor") });
        });
      }
      if (p.speeds.length) Element("div", { attrs: { "data-k-media-extra": "" } }, () => SpeedMenu({ player, speeds: p.speeds, label: labels.speed }));
      if (player.canUsePictureInPicture) {
        Element("div", { attrs: { "data-k-media-wide": "" } }, () => {
          MediaButton({
            label: player.isPictureInPicture ? labels.exitPictureInPicture : labels.pictureInPicture, onClick: player.togglePictureInPicture,
          }, () => Icon(PICTURE_IN_PICTURE));
        });
      }
      if (fullscreen) {
        MediaButton({ label: fullscreen.isActive ? labels.exitFullscreen : labels.fullscreen, onClick: fullscreen.toggle }, () =>
          Icon(fullscreen.isActive ? LEAVE_FULLSCREEN : FULLSCREEN));
      }
    });
  });
};

const PlayButton = ({ player, labels }: { player: PlayerState; labels: VideoPlayerLabels }): void => {
  const { isPlaying, hasEnded } = player;
  MediaButton({ label: isPlaying ? labels.pause : hasEnded ? labels.replay : labels.play, onClick: player.togglePlaying }, () =>
    (isPlaying ? MediaIcons.pause() : hasEnded ? MediaIcons.replay() : MediaIcons.play()));
};

const TimeText = ({ player, durationMs }: { player: PlayerState; durationMs?: number | null }): void => {
  const position = formatMediaTime(rememberPositionSeconds(player) * 1000);
  Text(`${position} / ${formatMediaTime(player.durationMs ?? durationMs ?? null)}`, {
    fontSize: "0.8125rem", modifier: Modifier.css({ "font-variant-numeric": "tabular-nums", "white-space": "nowrap" }).padding({ horizontal: 4 }),
  });
};

const VideoSeekBar = ({ player, labels, durationMs, previews }: ControlBarProps): void => {
  const isPointed = remember(() => mutableStateOf(false));
  const pictureAt = rememberSeekPreviews(previews, isPointed.value);
  SeekBar({
    player, durationMs, label: labels.seek, positionText: labels.position, colors: ON_PICTURE,
    // The bar is a little inside the player, so the dot is not cut off at the ends.
    modifier: Modifier.margin({ horizontal: 8 }).on("pointerenter", () => (isPointed.value = true)).on("focus", () => (isPointed.value = true)),
    pointContent: (positionMs) => {
      const picture = pictureAt(positionMs);
      Element("div", { modifier: Modifier.css({ display: "flex", "flex-direction": "column", "align-items": "center", gap: "4px" }) }, () => {
        if (picture) PreviewImage(picture);
        Text(formatMediaTime(positionMs), {
          fontSize: "0.8125rem",
          modifier: Modifier.padding({ horizontal: 6, vertical: 2 }).borderRadius(Shapes.extraSmall).background("rgb(0 0 0 / 0.75)").css({ "font-variant-numeric": "tabular-nums" }),
        });
      });
    },
  });
};
