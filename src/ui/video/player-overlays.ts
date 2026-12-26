import { Modifier, Element } from "../../framework.ts";
import type { PlayerState } from "../../video/index.ts";
import { useMotionCss } from "../theme/motion-css.ts";
import { Colors, Motion, Shapes, Typography } from "../theme/theme.ts";
import { Button } from "../button/button.ts";
import { Text } from "../text/text.ts";
import type { VideoPlayerLabels } from "./labels.ts";
import { MediaIcons } from "../player/media-icons.ts";

const cover = Modifier.position("absolute").css({ inset: "0", display: "flex", "align-items": "center", "justify-content": "center" });
/** Clicks go to the picture below. */
const decoration = cover.css({ "pointer-events": "none" });

export const CenterButton = (p: { labels: VideoPlayerLabels; hasEnded: boolean; onClick: () => void }): void => {
  Element("div", { modifier: decoration }, () => {
    Element("button", {
      modifier: Modifier.size(64).borderRadius(Shapes.full).background(Colors.scrim)
        .css({
          display: "inline-flex", "align-items": "center", "justify-content": "center", border: "0", color: "#fff", cursor: "pointer",
          "pointer-events": "auto",
        })
        .transition(`background-color ${Motion.fast}`).hover((m) => m.background("rgb(0 0 0 / 0.7)")).focus((m) => m.css({ "outline-color": "#fff" })),
      attrs: { type: "button", "aria-label": p.hasEnded ? p.labels.replay : p.labels.play },
      on: { click: () => p.onClick() },
    }, () => (p.hasEnded ? MediaIcons.replay(30) : MediaIcons.play(32)));
  });
};

export const LoadingSpinner = (label: string): void => {
  useMotionCss();
  Element("div", { modifier: decoration, attrs: { "data-k-media-late": "" } }, () => {
    Element("div", {
      modifier: Modifier.size(44).borderRadius(Shapes.full).css({ border: "3px solid rgb(255 255 255 / 0.3)", "border-top-color": "#fff" }),
      attrs: { role: "progressbar", "aria-label": label, "data-k-motion": "spin" },
    });
  });
};

export const ErrorMessage = (p: { message: string; retry: string; onRetry: () => void }): void => {
  Element("div", {
    modifier: cover.css({ "flex-direction": "column", gap: "12px", "text-align": "center" }).padding(16).background("rgb(0 0 0 / 0.75)"),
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
      style: Typography.title, modifier: Modifier.padding({ horizontal: 16, vertical: 8 }).borderRadius(Shapes.full).background(Colors.scrim),
    });
  });
};

export const CaptionLines = (p: { player: PlayerState; isRaised: boolean }): void => {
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
        modifier: Modifier.padding({ horizontal: 8, vertical: 2 }).borderRadius(Shapes.extraSmall).background("rgb(0 0 0 / 0.75)").css({ "line-height": "1.35" }),
      });
    }
  });
};
