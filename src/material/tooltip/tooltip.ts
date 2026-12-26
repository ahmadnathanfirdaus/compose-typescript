import {
  BasicTooltip, Element, fadeIn, fadeOut, mix, Modifier, scaleIn, scaleOut, widgetCss, type Content, type ModifierChain, type PopupAlign, type PopupSide, type WithModifier,
} from "../../framework.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { forcedEdge } from "../look/forced-edge.ts";
import { Colors, FontWeights, Shape, TextStyles } from "../theme/theme.ts";
import { contrastTextOn } from "../theme/tones.ts";
import { themeMotion } from "../transitions/theme-motion.ts";
import { InheritText } from "../typography/inherited-text.ts";

/** The side of the element, and which edges line up. "start" and "end" follow the reading direction. */
export type TooltipPlacement = PopupSide | `${PopupSide}-${"start" | "end"}`;
export interface TooltipDefaults extends Look<"container" | "content" | "border", "arrow"> {
  /** Where it goes when there is room, or else to the other side. Default: "bottom" */
  placement?: TooltipPlacement;
  /** Points at the element. */
  arrow?: boolean;
  /** How long the pointer has to rest on the element, in ms. Default: 100 */
  enterDelay?: number;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { tooltip: TooltipDefaults }
}
export interface TooltipProps extends WithModifier, TooltipDefaults {
  /** What it says. Without words there is no tooltip. */
  title: string;
  /** Draws something else than the words of `title`, which screen readers still read. */
  tooltip?: Content;
  /** For one with buttons or links in `tooltip`: its name for screen readers. People can then reach them. */
  contentDescription?: string;
}

const TIP = "data-m-tip";
const TOP = "[data-k-side=top]>*>";
const BOTTOM = "[data-k-side=bottom]>*>";
const LEFT = "[data-k-side=left]>*>";
const RIGHT = "[data-k-side=right]>*>";
const useTooltipCss = widgetCss("material-tooltip", [
  // A finger covers more than a pointer does.
  `@media (pointer:coarse){[${TIP}]{--m-tip-size:.875rem;--m-tip-line:1.14286em;--m-tip-weight:${FontWeights.regular};--m-tip-room:8px 16px}}`,
  `[${TIP}-arrow]{position:absolute}`,
  `${TOP}[${TIP}-arrow],${BOTTOM}[${TIP}-arrow]{width:1em;height:.5em;left:calc(var(--k-anchor-at) - .5em)}`,
  `${LEFT}[${TIP}-arrow],${RIGHT}[${TIP}-arrow]{width:.5em;height:1em;top:calc(var(--k-anchor-at) - .5em)}`,
  `${TOP}[${TIP}-arrow]{top:100%;clip-path:polygon(0 0,100% 0,50% 100%)}${BOTTOM}[${TIP}-arrow]{bottom:100%;clip-path:polygon(0 100%,50% 0,100% 100%)}`,
  `${LEFT}[${TIP}-arrow]{left:100%;clip-path:polygon(0 0,100% 50%,0 100%)}${RIGHT}[${TIP}-arrow]{right:100%;clip-path:polygon(100% 0,0 50%,100% 100%)}`,
]);

/** It grows out of the side of the element. */
const ORIGIN = { top: "center bottom", bottom: "center top", left: "right center", right: "left center" };
const MOTION = {
  enter: (side: keyof typeof ORIGIN) => fadeIn().plus(scaleIn({ initialScale: 0.75, transformOrigin: ORIGIN[side] })),
  exit: (side: keyof typeof ORIGIN) => fadeOut().plus(scaleOut({ targetScale: 0.75, transformOrigin: ORIGIN[side] })),
  animationSpec: themeMotion("shorter"),
};

const lookOf = (p: TooltipDefaults): ModifierChain => {
  const { container = mix(Colors.grey700, 92, "transparent"), content = p.colors?.container ? contrastTextOn(p.colors.container) : "rgb(255 255 255/1)", border } = p.colors ?? {};
  let m = Modifier.css({
    position: "relative", "background-color": container, "font-family": TextStyles.body1.fontFamily!, "font-size": "var(--m-tip-size,0.6875rem)", "font-weight": `var(--m-tip-weight,${FontWeights.medium})`,
    "line-height": "var(--m-tip-line,1.5)", padding: "var(--m-tip-room,4px 8px)", "max-width": "300px", "overflow-wrap": "break-word", "text-align": "start", cursor: "default",
  }).color(content).borderRadius(Shape.borderRadius).attr(TIP, "").then(forcedEdge());
  if (border) m = m.border(1, border);
  return m.overrideWith(lookModifier(p));
};

/**
 * A few words about the element inside, such as the name of an icon: `Tooltip({ title: "Delete" }, () => IconButton(...))`. It shows
 * below the pointer, with the focus of the keyboard, and after a long press; Escape hides it. People on phones rarely find it, so do not
 * put anything there that they need. A button that is switched off gets no pointer: put a Box around it.
 */
export const Tooltip = (props: TooltipProps, content: Content): void => {
  const p = { ...props, ...lookFor("tooltip", props) };
  const { title, tooltip, placement = "bottom", enterDelay = 100, parts = {}, colors = {} } = p;
  if (!title) return content();
  useTooltipCss();
  const [side, align = "center"] = placement.split("-") as [PopupSide, PopupAlign?];
  BasicTooltip({
    text: title, label: p.contentDescription, side, align, gap: 14, openDelayMillis: enterDelay, ...MOTION,
    // The arrow is outside of the box, so this one does not cut it off.
    modifier: Modifier.css({ overflow: "visible" }),
    tooltip: () => {
      Element("div", { modifier: lookOf(p).overrideWith(p.modifier) }, () => {
        if (tooltip) InheritText(tooltip);
        else Element("span", { text: title });
        if (p.arrow) Element("span", { modifier: Modifier.css({ "background-color": colors.container ?? mix(Colors.grey700, 92, "transparent") }).attrs({ [`${TIP}-arrow`]: "", "aria-hidden": "true" }).overrideWith(parts.arrow) });
      });
    },
  }, content);
};
