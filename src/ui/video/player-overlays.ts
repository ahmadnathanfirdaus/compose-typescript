import { BasicButton, mix, Modifier, Element, type ModifierChain } from "../../framework.ts";
import type { PlayerState } from "../../video/index.ts";
import { useMotionCss } from "../theme/motion-css.ts";
import { raised } from "../look/relief.ts";
import { Colors, Elevation, Motion, Shapes, Sizes, Typography } from "../theme/theme.ts";
import { Button } from "../button/button.ts";
import { Text } from "../text/text.ts";
import type { VideoPlayerLabels } from "./labels.ts";
import { MediaIcons } from "../player/media-icons.ts";
import { SHADE } from "../player/on-picture.ts";

const cover = Modifier.position("absolute").css({ inset: "0", display: "flex", "align-items": "center", "justify-content": "center" });
/** Clicks go to the picture below. */
const decoration = cover.css({ "pointer-events": "none" });

/** The one large key: whatever else is on the picture lies flat. */
const bigKey = raised({ color: Colors.primary, contentColor: Colors.onPrimary, edge: Colors.primaryEdge, height: Sizes.edgeLarge, shape: Shapes.medium, shadow: Elevation.level3 })
  .width(76).height(64).css({ display: "inline-flex", "align-items": "center", "justify-content": "center", "pointer-events": "auto" });

export const CenterButton = (p: { labels: VideoPlayerLabels; hasEnded: boolean; onClick: () => void; modifier?: ModifierChain }): void => {
  Element("div", { attrs: { "data-k-media-center": "" } }, () => {
    BasicButton({ contentDescription: p.hasEnded ? p.labels.replay : p.labels.play, onClick: p.onClick, modifier: bigKey.overrideWith(p.modifier) }, () =>
      (p.hasEnded ? MediaIcons.replay(30) : MediaIcons.play(32)));
  });
};

export const LoadingSpinner = (label: string): void => {
  useMotionCss();
  Element("div", { modifier: decoration, attrs: { "data-k-media-late": "" } }, () => {
    Element("div", {
      modifier: Modifier.size(44).borderRadius("50%").css({ border: `3px solid ${mix(Colors.onSurface, 30, "transparent")}`, "border-top-color": Colors.onSurface }),
      attrs: { role: "progressbar", "aria-label": label, "data-k-motion": "spin" },
    });
  });
};

export const ErrorMessage = (p: { message: string; retry: string; onRetry: () => void; modifier?: ModifierChain }): void => {
  Element("div", {
    modifier: cover.css({ "flex-direction": "column", gap: "12px", "text-align": "center" }).padding(16).background(SHADE).overrideWith(p.modifier),
    attrs: { role: "alert" },
  }, () => {
    Text(p.message, { style: Typography.body });
    Button({ onClick: p.onRetry }, () => Text(p.retry));
  });
};

/** What a double tap did. The new position is also in the seek bar, so this is only for the eyes. */
export const SkipFeedback = (deltaMs: number): void => {
  const isBack = deltaMs < 0;
  Element("div", {
    modifier: decoration.css({ "justify-content": isBack ? "flex-start" : "flex-end" }).padding({ horizontal: "12%" }),
    attrs: { "aria-hidden": "true" },
  }, () => {
    Text(`${isBack ? "−" : "+"}${Math.abs(deltaMs) / 1000}`, {
      style: Typography.title, modifier: Modifier.padding({ horizontal: 16, vertical: 8 }).borderRadius(Shapes.small).background(SHADE),
    });
  });
};

export const CaptionLines = (p: { player: PlayerState; isRaised: boolean; line?: ModifierChain }): void => {
  const { captionLines } = p.player;
  if (!captionLines.length) return;
  Element("div", {
    modifier: Modifier.position("absolute", { left: 0, right: 0, bottom: p.isRaised ? 100 : 16 }).transition(`bottom ${Motion.fast}`)
      .css({ display: "flex", "flex-direction": "column", "align-items": "center", gap: "2px", "pointer-events": "none", "text-align": "center" })
      .padding({ horizontal: 16 }),
  }, () => {
    for (const line of captionLines) {
      // Grows with the player, also in full screen.
      Text(line, {
        fontSize: "clamp(0.875rem, 3cqi, 1.75rem)",
        modifier: Modifier.padding({ horizontal: 8, vertical: 2 }).borderRadius(Shapes.extraSmall).background(SHADE).css({ "line-height": "1.35" }).overrideWith(p.line),
      });
    }
  });
};
