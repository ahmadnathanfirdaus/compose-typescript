import { BasicTooltip, Element, Modifier, type PopupPlacement, type Content, type WithModifier } from "../../framework.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { Colors, Elevation, Shapes, Spacing, Typography } from "../theme/theme.ts";
import { Text } from "../text/text.ts";
import { contentOn } from "./content-on.ts";
import { floatingLook, floatingMotion, type FloatingColors } from "./popup-surface.ts";

export interface TooltipLook extends Look<"container" | "content" | "border"> {}
export interface RichTooltipLook extends Look<FloatingColors, "title" | "text" | "action"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { tooltip: TooltipLook; richTooltip: RichTooltipLook }
}

interface TooltipBase extends WithModifier, PopupPlacement {
  text: string;
  openDelayMillis?: number;
}
export interface TooltipProps extends TooltipBase, TooltipLook {}

const boxOf = (p: TooltipBase) => ({ text: p.text, openDelayMillis: p.openDelayMillis, side: p.side, align: p.align, gap: p.gap ?? 8, ...floatingMotion });
const readable = Modifier.css({ "white-space": "normal", "text-align": "start", "font-weight": "400", cursor: "default" });

/**
 * A few words about the element inside. Shows on hover, keyboard focus, and a long press; Escape hides it.
 * People on phones rarely find it, so do not put anything there that they need.
 */
export const Tooltip = (props: TooltipProps, content: Content): void => {
  const p = { ...props, ...lookFor("tooltip", props) };
  const { container = Colors.inverseSurface, content: color = contentOn(container), border = "transparent" } = p.colors ?? {};
  const look = readable.background(container).color(color).border(1, border).borderRadius(Shapes.extraSmall).padding({ horizontal: 8, vertical: 4 })
    .shadow(Elevation.level3).widthIn({ max: 240 }).overrideWith(lookModifier({ ...p, textStyle: undefined }));
  BasicTooltip({ ...boxOf(p), modifier: look.overrideWith(p.modifier), tooltip: () => Text(p.text, { style: { ...Typography.labelSmall, ...p.textStyle } }) }, content);
};

export interface RichTooltipProps extends TooltipBase, RichTooltipLook {
  title?: string;
  /** Buttons or links below the text. They can be reached with the mouse and the Tab key. */
  action?: Content;
}
const richShape = Modifier.css({ display: "grid", gap: "4px", "justify-items": "start", width: "min(300px, calc(100vw - 16px))" });

/** A longer explanation, with a title and an action. */
export const RichTooltip = (props: RichTooltipProps, content: Content): void => {
  const p = { ...props, ...lookFor("richTooltip", props) };
  const { parts = {}, action } = p;
  BasicTooltip({
    ...boxOf(p), label: action && (p.title ?? p.text), modifier: readable.then(richShape).then(floatingLook({ ...p, textStyle: undefined }, Spacing.large)).overrideWith(p.modifier),
    tooltip: () => {
      if (p.title) Text(p.title, { style: Typography.titleSmall, modifier: parts.title });
      Text(p.text, { style: { ...Typography.bodySmall, ...p.textStyle }, modifier: Modifier.color(p.colors?.content ?? Colors.muted).overrideWith(parts.text) });
      if (action) Element("div", { modifier: Modifier.padding({ top: Spacing.small }).overrideWith(parts.action) }, action);
    },
  }, content);
};
