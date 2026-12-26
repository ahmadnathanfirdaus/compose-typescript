import { emit, Modifier, touchTarget, type Content, type ModifierChain, type Sides } from "../../framework.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { forcedEdge } from "../look/forced-edge.ts";
import { ICON_SIZE } from "../icon/svg-icon.ts";
import { emitPressable, type PressableProps, type WithRipple } from "../press/pressable.ts";
import { Spinner } from "../progress/spinner.ts";
import { colorRole, type ColorName } from "../theme/color-roles.ts";
import { Colors, createTransition, dense, Shadows, Shape } from "../theme/theme.ts";
import { contrastTextOn, darkToneOf, lightDark, tintOf } from "../theme/tones.ts";
import { InheritText } from "../typography/inherited-text.ts";
import { variantModifier } from "../typography/typography.ts";
import { joinedCorners, LocalGroup, type GroupOrientation } from "./joined.ts";
import { withSpinner } from "./loading.ts";

export type ButtonVariant = "text" | "outlined" | "contained";
export type ButtonSize = "small" | "medium" | "large";
export type ButtonColor = ColorName | "inherit";

/** `container` is the area, and `content` its text. With another container, the text and the darker tone below the pointer follow from it. */
export interface ButtonLook extends Look<"container" | "content" | "border", "startIcon" | "endIcon" | "loadingIndicator"> {}
export interface ButtonDefaults extends ButtonLook, WithRipple {
  /** "contained" for the main action, "outlined" for the next one, and "text" for the rest. Default: "text" */
  variant?: ButtonVariant;
  /** Default: "medium" */
  size?: ButtonSize;
  /** "inherit" takes the color of the text around it. Default: "primary" */
  color?: ButtonColor;
  /** A contained button without a shadow. */
  disableElevation?: boolean;
  /** As wide as what is around it. */
  fullWidth?: boolean;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { button: ButtonDefaults }
}
/** While `loading`, a spinner takes the place of the words, without changing the size. */
export interface ButtonProps extends PressableProps, ButtonDefaults {
  startIcon?: Content;
  endIcon?: Content;
  /** Where the spinner is. "start" and "end" take the place of that icon, and leave the words. Default: "center" */
  loadingPosition?: "start" | "center" | "end";
}

/** Room at the sides of each variant, and above and below, with the size of the text and of the icons. */
const SIZES = {
  small: { text: 5, outlined: 10, contained: 10, vertical: 4, fontSize: "0.8125rem", icon: "18px" },
  medium: { text: 8, outlined: 16, contained: 16, vertical: 6, fontSize: undefined, icon: "20px" },
  large: { text: 11, outlined: 22, contained: 22, vertical: 8, fontSize: "0.9375rem", icon: "22px" },
} as const;
/** Its line is part of its size, so all variants are equally high. */
const paddingOf = (variant: ButtonVariant, size: ButtonSize, line: number): Sides => {
  const { vertical, [variant]: horizontal } = SIZES[size];
  return { horizontal: horizontal - line, vertical: dense(vertical - line) };
};

interface Face {
  container: string;
  content: string;
  border?: string;
  /** While the pointer is over it. */
  over: string;
  borderOver?: string;
}
const faceOf = (variant: ButtonVariant, color: ButtonColor, { container, content, border }: NonNullable<ButtonLook["colors"]> = {}): Face => {
  const role = color === "inherit" ? undefined : colorRole(color);
  if (variant === "contained") {
    const usual = role ? { container: role.main, over: role.dark, content: role.contrastText }
      : { container: lightDark(Colors.grey300, Colors.grey800), over: lightDark(Colors.grey100, Colors.grey700), content: "inherit" };
    const own = container && { container, over: darkToneOf(container), content: contrastTextOn(container) };
    return { ...(own || usual), ...(content && { content }), border };
  }
  const text = content ?? role?.text ?? "inherit";
  const over = container ? darkToneOf(container) : role || content ? tintOf(text, "hover") : Colors.actionHover;
  const line = variant === "outlined" ? border ?? (role || content ? tintOf(text, "line") : "currentColor") : border;
  return { container: container ?? "transparent", content: content ?? (container ? contrastTextOn(container) : text), over, border: line, borderOver: border ?? (text === "inherit" ? "currentColor" : text) };
};

const TRANSITION = createTransition(["background-color", "box-shadow", "border-color", "color"], { duration: "short" });

/** The line between two buttons of a group. */
const seamOf = (variant: ButtonVariant, color: ButtonColor, orientation: GroupOrientation): ModifierChain => {
  const [end, start] = orientation === "horizontal" ? ["border-inline-end", "margin-inline-start"] : ["border-bottom", "margin-top"];
  const role = color === "inherit" ? undefined : colorRole(color);
  // Two outlines would be 2px, so one lies on the other, and the one that is seen is that of the button below the pointer.
  if (variant === "outlined") return Modifier.css({ [start]: "var(--m-pull,0px)", [`${end}-color`]: `var(--m-seam,${role ? tintOf(role.text, "line") : "currentColor"})` }).hover((m) => m.css({ [`${end}-color`]: role?.text ?? "currentColor", "z-index": "1" }));
  const line = variant === "contained" ? role?.dark ?? Colors.grey400 : role ? tintOf(role.text, "line") : lightDark("rgb(0 0 0/.23)", "rgb(255 255 255/.23)");
  return Modifier.css({ [end]: `var(--m-line,0px) solid ${line}` }).disabled((m) => m.css({ [`${end}-color`]: Colors.actionDisabled }));
};

/** Internal: what a button looks like, for others that look like one. */
export const buttonModifier = (p: ButtonDefaults, group?: GroupOrientation): ModifierChain => {
  const { variant = "text", size = "medium", color = "primary" } = p;
  const { container, content, over, border, borderOver } = faceOf(variant, color, p.colors);
  const { fontSize } = SIZES[size];
  let m = variantModifier("button").widthIn({ min: group ? 40 : 64 }).padding(paddingOf(variant, size, border ? 1 : 0)).transition(TRANSITION)
    .css({ "background-color": container, "border-radius": group ? joinedCorners() : Shape.borderRadius }).color(content)
    .hover((at) => at.css({ "background-color": over }))
    .disabled((at) => at.color(Colors.actionDisabled).css({ "background-color": variant === "contained" ? Colors.actionDisabledBackground : "transparent" }));
  if (fontSize) m = m.css({ "font-size": fontSize });
  if (p.fullWidth) m = m.fillMaxWidth();
  if (border) {
    m = m.border(1, border).hover((at) => at.css({ "border-color": borderOver ?? border })).disabled((at) => at.css({ "border-color": Colors.actionDisabledBackground }));
  }
  if (variant === "contained" && !p.disableElevation && !group) {
    m = m.shadow(Shadows[2]).hover((at) => at.shadow(Shadows[4])).focus((at) => at.shadow(Shadows[6])).active((at) => at.shadow(Shadows[8])).disabled((at) => at.shadow("none"));
  }
  if (variant === "contained") m = m.then(forcedEdge());
  if (group) m = m.then(seamOf(variant, color, group)).focus((at) => at.css({ "z-index": "1" }));
  return m.overrideWith(lookModifier(group && p.shape !== undefined ? { ...p, shape: joinedCorners(typeof p.shape === "number" ? `${p.shape}px` : p.shape) } : p));
};

const iconModifier = (side: "start" | "end", size: ButtonSize): ModifierChain =>
  Modifier.css({ display: "inline-flex", "align-items": "center", "justify-content": "center", "flex-shrink": "0", "min-width": SIZES[size].icon, [ICON_SIZE]: SIZES[size].icon })
    .css({ [`margin-inline-${side}`]: size === "small" ? "-2px" : "-4px", [`margin-inline-${side === "start" ? "end" : "start"}`]: "8px" });

/** The words with an icon before or after them, or the spinner in its place. */
const withIcons = (p: ButtonProps, content: Content): Content => {
  const { startIcon, endIcon, size = "medium", loading, loadingPosition, parts = {} } = p;
  const slot = (side: "start" | "end", icon: Content | undefined, modifier?: ModifierChain) => {
    const isLoading = loading && loadingPosition === side;
    if (icon || isLoading) emit("span", iconModifier(side, size).overrideWith(modifier).toProps(), isLoading ? () => Spinner(16, parts.loadingIndicator) : icon);
  };
  return () => {
    slot("start", startIcon, parts.startIcon);
    InheritText(content);
    slot("end", endIcon, parts.endIcon);
  };
};

/**
 * A button, or with `href` a link that looks like one:
 *
 *   Button({ variant: "contained", onClick: save }, () => Typography("Save"));
 */
export const Button = (props: ButtonProps, content: Content): void => {
  const p: ButtonProps = { ...props, ...lookFor("button", props) };
  const group = LocalGroup.current;
  const isInMiddle = !p.loadingPosition || p.loadingPosition === "center";
  // In a group the areas for fingers would lie on each other.
  const look = buttonModifier(p, group).then(group ? undefined : touchTarget());
  emitPressable(p, look, withSpinner(p, withIcons(p, content), { isInMiddle, spinner: p.parts?.loadingIndicator }));
};
