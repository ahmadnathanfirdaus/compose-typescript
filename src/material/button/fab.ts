import { px, touchTarget, type Content, type ModifierChain } from "../../framework.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { forcedEdge } from "../look/forced-edge.ts";
import { emitPressable, type PressableProps, type WithRipple } from "../press/pressable.ts";
import { colorRole, type ColorName } from "../theme/color-roles.ts";
import { Colors, createTransition, denseHeight, INK, Shadows, ZIndex } from "../theme/theme.ts";
import { contrastTextOn, darkToneOf } from "../theme/tones.ts";
import { InheritText } from "../typography/inherited-text.ts";
import { variantModifier } from "../typography/typography.ts";
import type { ButtonSize } from "./button.ts";
import { withSpinner } from "./loading.ts";

export interface FabDefaults extends Look<"container" | "content" | "border", "loadingIndicator">, WithRipple {
  /** "extended" has words next to the icon. Default: "circular" */
  variant?: "circular" | "extended";
  /** 40, 48, or 56px, and 34, 40, or 48px high for "extended". Default: "large" */
  size?: ButtonSize;
  /** Default: "default", a light gray */
  color?: "default" | "inherit" | ColorName;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { fab: FabDefaults }
}
interface CircularFabProps extends PressableProps, FabDefaults {
  variant?: "circular";
  /** The name for screen readers. A round one needs it, because it only shows an icon. */
  contentDescription: string;
}
interface ExtendedFabProps extends PressableProps, FabDefaults {
  variant: "extended";
}
export type FabProps = CircularFabProps | ExtendedFabProps;

const CIRCLES = { small: 40, medium: 48, large: 56 };
const EXTENDED = { small: 34, medium: 40, large: 48 };

/** Internal: what a Fab looks like, for others that look like one. */
export const fabModifier = (p: FabDefaults): ModifierChain => {
  const { variant = "circular", size = "large", color = "default", colors = {} } = p;
  const role = color === "default" || color === "inherit" ? undefined : colorRole(color);
  const container = colors.container ?? role?.main ?? Colors.grey300;
  const over = colors.container ? darkToneOf(colors.container) : role?.dark ?? Colors.grey100;
  const content = colors.content ?? (colors.container ? contrastTextOn(colors.container) : role?.contrastText ?? (color === "inherit" ? "inherit" : INK));
  const isRound = variant === "circular";
  const height = denseHeight((isRound ? CIRCLES : EXTENDED)[size]);
  let m = variantModifier("button").then(forcedEdge()).css({ "background-color": container, "z-index": ZIndex.fab, "flex-shrink": "0" }).color(content)
    .height(height).borderRadius(isRound ? "50%" : px(EXTENDED[size] / 2)).shadow(Shadows[6])
    .transition(createTransition(["background-color", "box-shadow", "border-color"], { duration: "short" }))
    .hover((at) => at.css({ "background-color": over })).active((at) => at.shadow(Shadows[12]))
    .disabled((at) => at.color(Colors.actionDisabled).shadow("none").css({ "background-color": Colors.actionDisabledBackground }));
  m = isRound ? m.width(height) : m.widthIn({ min: height }).padding({ horizontal: size === "small" ? 8 : 16 });
  if (colors.border) m = m.border(1, colors.border);
  return m.overrideWith(lookModifier(p));
};

/**
 * The main action of a page, floating above it. Its place comes from the modifier:
 *
 *   Fab({ color: "primary", contentDescription: "Write", modifier: Modifier.position("fixed").css({ right: "16px", bottom: "16px" }) }, () => SvgIcon(EDIT));
 */
export const Fab = (props: FabProps, content: Content): void => {
  const p = { ...props, ...lookFor("fab", props) } as FabProps;
  emitPressable(p, fabModifier(p).then(touchTarget()), withSpinner(p, () => InheritText(content), { spinner: p.parts?.loadingIndicator }));
};
