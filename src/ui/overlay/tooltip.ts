import type { PopupPlacement } from "../../basic/overlay/popup-position.ts";
import { TooltipSurface } from "../../basic/overlay/tooltip-surface.ts";
import type { Content } from "../../runtime/composer.ts";
import { Modifier } from "../../style/modifier.ts";
import { Colors, Shapes, Typography } from "../../style/theme.ts";
import type { WithModifier } from "../element.ts";
import { Text } from "../text/text.ts";
import { floating, floatingMotion } from "./popup-surface.ts";

export interface TooltipProps extends WithModifier, PopupPlacement {
  text: string;
  openDelayMillis?: number;
}

const placed = (p: PopupPlacement) => ({ gap: p.gap ?? 6, ...floatingMotion });
const readable = Modifier.css({ "white-space": "normal", "text-align": "start", "font-weight": "400", cursor: "default" });
// Browsers draw a border around everything in the top layer.
const plainLook = readable.css({ border: "0" }).background(Colors.inverseSurface).color(Colors.onInverseSurface).borderRadius(Shapes.extraSmall).padding({ horizontal: 8, vertical: 5 })
  .css({ "max-width": "240px" });

/**
 * A few words about the element inside. Shows on hover, keyboard focus, and a long press; Escape hides it.
 * People on phones rarely find it, so do not put anything there that they need.
 */
export const Tooltip = (p: TooltipProps, content: Content): void => {
  TooltipSurface({ ...p, ...placed(p), modifier: plainLook.then(p.modifier), tooltip: () => Text(p.text, { style: Typography.labelSmall }) }, content);
};

export interface RichTooltipProps extends TooltipProps {
  title?: string;
  /** Buttons or links below the text. They can be reached with the mouse and the Tab key. */
  action?: Content;
}
const richLook = readable.then(floating).css({ display: "grid", gap: "6px", "justify-items": "start", width: "min(300px, calc(100vw - 16px))" }).padding(12);

/** A longer explanation, with a title and an action. */
export const RichTooltip = (p: RichTooltipProps, content: Content): void => {
  TooltipSurface({
    ...p, ...placed(p), label: p.action && (p.title ?? p.text), modifier: richLook.then(p.modifier),
    tooltip: () => {
      if (p.title) Text(p.title, { style: Typography.titleSmall });
      Text(p.text, { style: Typography.bodySmall, color: Colors.muted });
      p.action?.();
    },
  }, content);
};
