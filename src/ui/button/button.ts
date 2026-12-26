import { touchTarget, emit, mix, Modifier, type Content, type ModifierChain, type Sides, type TextStyle } from "../../framework.ts";
import { emitButton, emitLoadingLabel, textCss, type PressProps } from "../../building-blocks/index.ts";
import { useMotionCss } from "../theme/motion-css.ts";
import { lookFor, lookModifier, withModifierColor, type Look } from "../look/customize.ts";
import { PRESSED, quiet, raised } from "../look/relief.ts";
import { Colors, Elevation, Shapes, Sizes, Typography } from "../theme/theme.ts";

export type ButtonVariant = "filled" | "tonal" | "elevated" | "outlined" | "text";
export type ButtonSize = "small" | "medium" | "large";

/** `container` is the key itself, and `edge` its side. With another container, the other two follow from it. */
export type ButtonColors = "container" | "content" | "edge" | "border";
export interface ButtonLook extends Look<ButtonColors, "icon" | "spinner"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks {
    /** Also for LinkButton, both halves of a SplitButton, and ToggleButton. */
    button: ButtonLook;
    iconButton: ButtonLook;
  }
}

type KeyVariant = Exclude<ButtonVariant, "text">;
const KEYS: Record<KeyVariant, { container: string; content: string; edge: string; border?: string; shadow?: string }> = {
  filled: { container: Colors.primary, content: Colors.onPrimary, edge: Colors.primaryEdge },
  tonal: { container: Colors.primaryContainer, content: Colors.onPrimaryContainer, edge: mix(Colors.primaryEdge, 55, Colors.primaryContainer) },
  // For the place above a picture or a map, where nobody knows the color below.
  elevated: { container: Colors.key, content: Colors.onSurface, edge: Colors.keyEdge, shadow: Elevation.level3 },
  outlined: { container: Colors.key, content: Colors.onSurface, edge: Colors.keyEdge, border: Colors.outline },
};

interface SizeLook {
  height: string;
  edge: string;
  style: TextStyle;
  padding: Sides;
}
/** What is taken away from half of the height, so the spacing follows the density. */
const padding = (height: string, across: number, along: number): Sides => ({ horizontal: `calc(${height} / 2 - ${across}px)`, vertical: `calc(${height} / 2 - ${along}px)` });
const SIZES: Record<ButtonSize, SizeLook> = {
  small: { height: Sizes.small, edge: Sizes.edgeSmall, style: Typography.label, padding: padding(Sizes.small, 5, 13) },
  medium: { height: Sizes.control, edge: Sizes.edge, style: Typography.labelLarge, padding: padding(Sizes.control, 4, 15) },
  large: { height: Sizes.large, edge: Sizes.edgeLarge, style: { ...Typography.labelLarge, fontSize: Typography.bodyLarge.fontSize }, padding: padding(Sizes.large, 2, 18) },
};

const SHAPE = Modifier.css({
  display: "inline-flex", "align-items": "center", "justify-content": "center", gap: "8px", "text-align": "center", "text-decoration": "none",
  // In a full row its words stay whole. A label that is wider than the screen gets a second line.
  "flex-shrink": "0", "max-width": "100%",
});
const lookOf = (variant: ButtonVariant, size: ButtonSize, look: ButtonLook): ModifierChain => {
  const { colors = {} } = look;
  const { height, edge: far, style, padding: around } = SIZES[size];
  const own = lookModifier(look);
  const base = SHAPE.css(textCss({ style })).heightIn({ min: height }).padding(around);
  if (variant === "text") {
    return base.background(colors.container ?? "transparent").color(colors.content ?? Colors.primaryText).borderRadius(Shapes.small)
      .border(1, colors.border ?? "transparent").then(quiet()).overrideWith(own);
  }
  const { container, content, edge, border, shadow } = KEYS[variant];
  // Somebody who gives another color gets the side and the text that go with it.
  const other = colors.container;
  const face = raised({
    color: other ?? container, contentColor: colors.content ?? (other ? undefined : content), edge: colors.edge ?? (other ? undefined : edge), height: far, shadow,
  });
  const line = colors.border ?? (other ? undefined : border);
  return base.then(face).then(line ? Modifier.border(1, line) : undefined).overrideWith(own);
};

const SWITCHED_OFF = Modifier.css({ ...PRESSED, cursor: "not-allowed", opacity: "0.5" });
/** Down and still in full color: it was pressed, and works on it. */
const LOADING = Modifier.css({ ...PRESSED, cursor: "progress", opacity: "1" });

/** Button look. Can also be applied to a Link so it looks like a button. */
export const ButtonDefaults = {
  modifier: (variant: ButtonVariant = "filled", enabled = true, size: ButtonSize = "medium", look: ButtonLook = {}): ModifierChain => {
    const m = lookOf(variant, size, look);
    // A link has no disabled attribute, so this is said here once more.
    return enabled ? m : m.overrideWith(variant === "text" ? SWITCHED_OFF.background(look.colors?.container ?? "transparent") : SWITCHED_OFF);
  },
};

/** While `loading`, a spinner takes the place of the content, without changing the size. */
export interface ButtonProps extends PressProps, ButtonLook {
  variant?: ButtonVariant;
  size?: ButtonSize;
  leadingIcon?: Content;
  trailingIcon?: Content;
}

/** The content, with a spinner in its place while loading. */
const withSpinner = (p: PressProps & ButtonLook, content: Content): Content => () => {
  const { loading } = p;
  // Still there but not seen, so the button keeps its width and its name.
  emit("span", Modifier.css({ display: "inline-flex", "align-items": "center", "justify-content": "center", gap: "inherit" }).alpha(loading ? 0 : 1).toProps(), content);
  if (loading) {
    useMotionCss();
    emit("span", {
      ...Modifier.position("absolute").size("1.15em").borderRadius("50%")
        .css({ inset: "0", margin: "auto", border: "2px solid currentColor", "border-top-color": "transparent", "forced-color-adjust": "none" })
        .attrs({ "aria-hidden": "true", "data-k-motion": "spin" }).overrideWith(p.parts?.spinner).toProps(),
    });
  }
  emitLoadingLabel(p);
};

/** The area for fingers. Large buttons are never below 44px. */
export const reach = (size?: ButtonSize): ModifierChain | undefined => (size === "large" ? undefined : touchTarget());

/** Not a composable, so an ordinary button does not cost an extra scope. */
const pressable = (p: PressProps & ButtonLook, look: ModifierChain, content: Content): void => {
  if (p.loading === undefined) return emitButton(p, look.overrideWith(p.modifier), content);
  const placed = look.position("relative");
  emitButton(p, (p.loading ? placed.overrideWith(LOADING) : placed).overrideWith(p.modifier), withSpinner(p, content));
};

const ICON = Modifier.css({ display: "inline-flex", "flex-shrink": "0" });
/** The content with an icon before or after it. An icon has air of its own, so it comes a little closer to the side. */
export const withIcons = (p: Pick<ButtonProps, "leadingIcon" | "trailingIcon" | "parts">, content: Content): Content => {
  const { leadingIcon, trailingIcon } = p;
  if (!leadingIcon && !trailingIcon) return content;
  const icon = (side: "start" | "end", draw: Content) =>
    emit("span", ICON.css({ [`margin-inline-${side}`]: "-4px" }).overrideWith(p.parts?.icon).toProps(), draw);
  return () => {
    if (leadingIcon) icon("start", leadingIcon);
    content();
    if (trailingIcon) icon("end", trailingIcon);
  };
};

/** For a button that goes to another page, use LinkButton. */
export const Button = (props: ButtonProps, content: Content): void => {
  const p = withModifierColor({ ...props, ...lookFor("button", props) });
  pressable(p, ButtonDefaults.modifier(p.variant, p.enabled, p.size, p).then(reach(p.size)), withIcons(p, content));
};

export type IconButtonVariant = "standard" | "filled" | "tonal" | "outlined";
export interface IconButtonProps extends PressProps, ButtonLook {
  /** Required, because icons have no text. */
  contentDescription: string;
  variant?: IconButtonVariant;
  /** Width and height in px, or a name: 34, 44, or 56. Below 44 the touch area stays 44. */
  size?: ButtonSize | number;
}
/** A button with only an icon. */
export const IconButton = (props: IconButtonProps, content: Content): void => {
  const p = withModifierColor({ ...props, ...lookFor("iconButton", props) });
  const { variant = "standard", size = "medium" } = p;
  const named = typeof size === "string" ? size : size < 44 ? "small" : "medium";
  const side = typeof size === "string" ? SIZES[size].height : size;
  const isQuiet = variant === "standard";
  const colors = isQuiet ? { content: "inherit", ...p.colors } : p.colors;
  const look = ButtonDefaults.modifier(isQuiet ? "text" : variant, p.enabled, named, { ...p, colors, contentPadding: p.contentPadding ?? 0 });
  pressable(p, look.size(side).heightIn({ min: side }).css({ "max-width": "none" }).then(typeof size === "number" && size >= 44 ? undefined : reach(named === size ? named : "small")).semantics(p.contentDescription), content);
};
