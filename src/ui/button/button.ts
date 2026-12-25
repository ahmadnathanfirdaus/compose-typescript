import { emit, type Content } from "../../runtime/composer.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { Colors } from "../../style/theme.ts";
import { stateLayer, touchTarget } from "../content/state-layer.ts";
import { shadowOf } from "../content/elevation.ts";
import type { WithModifier } from "../element.ts";

export type ButtonVariant = "filled" | "tonal" | "elevated" | "outlined" | "text";
export type ButtonSize = "small" | "medium" | "large";

interface VariantLook { background: string; color: string; border: string }
const LOOK: Record<ButtonVariant, VariantLook> = {
  filled: { background: Colors.primary, color: Colors.onPrimary, border: Colors.primary },
  tonal: { background: Colors.primaryContainer, color: Colors.onPrimaryContainer, border: "transparent" },
  elevated: { background: Colors.surface, color: Colors.primary, border: "transparent" },
  outlined: { background: "transparent", color: Colors.primary, border: Colors.outline },
  text: { background: "transparent", color: Colors.primary, border: "transparent" },
};

const sizeOf = (size: ButtonSize): ModifierChain => {
  if (size === "small") {
    return Modifier.heightIn({ min: 36 }).padding({ horizontal: 12, vertical: 6 }).css({ "font-size": "0.9375rem", "white-space": "nowrap" }).then(touchTarget());
  }
  if (size === "large") return Modifier.heightIn({ min: 56 }).padding({ horizontal: 24, vertical: 12 }).css({ "font-size": "1.125rem" });
  return Modifier.heightIn({ min: 44 }).padding({ horizontal: 18, vertical: 8 });
};

const feedback = (variant: ButtonVariant): ModifierChain => {
  if (variant === "filled") return Modifier.hover((m) => m.css({ filter: "brightness(1.1)" }));
  if (variant === "tonal") return stateLayer();
  if (variant === "elevated") return Modifier.shadow(shadowOf(1)!).then(stateLayer(true, shadowOf(2)));
  return Modifier.hover((m) => m.background(Colors.surfaceVariant));
};

/** Button look. Can also be applied to a Link so it looks like a button. */
export const ButtonDefaults = {
  modifier: (variant: ButtonVariant = "filled", enabled = true, size: ButtonSize = "medium"): ModifierChain => {
    const { background, color, border } = LOOK[variant];
    const look = Modifier
      .css({
        display: "inline-flex", "align-items": "center", "justify-content": "center", gap: "8px",
        "font-weight": "600", "text-decoration": "none",
      })
      .then(sizeOf(size))
      .borderRadius(8)
      .border(1, border)
      .background(background)
      .color(color)
      .alpha(enabled ? 1 : 0.5);
    return (enabled ? look.then(feedback(variant)).active((m) => m.offset(0, 1)) : look)
      .css({ cursor: enabled ? "pointer" : "not-allowed" })
      .transition("filter 120ms ease, background 120ms ease, translate 120ms ease");
  },
};

/** What Button and IconButton share. */
interface PressProps extends WithModifier {
  onClick?: () => void;
  enabled?: boolean;
  type?: "button" | "submit";
  /**
   * Shows a spinner in place of the content, without changing the size, and ignores presses. The button keeps the
   * focus, and it does not submit its form. Pass false before and after, rather than leaving it out.
   */
  loading?: boolean;
  /** Announced when loading starts, e.g. "Saving". */
  loadingLabel?: string;
}
export interface ButtonProps extends PressProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  leadingIcon?: Content;
  trailingIcon?: Content;
}

const HIDDEN = Modifier.position("absolute").size(1).css({ overflow: "hidden", "clip-path": "inset(50%)", "white-space": "nowrap" });

const busyContent = (loading: boolean, label: string | undefined, content: Content): void => {
  // Still there but not seen, so the button keeps its width and its name.
  emit("span", Modifier.css({ display: "inline-flex", "align-items": "center", "justify-content": "center", gap: "inherit" }).alpha(loading ? 0 : 1).toProps(), content);
  if (loading) {
    emit("span", {
      ...Modifier.position("absolute").size("1.15em").borderRadius("50%")
        .css({ inset: "0", margin: "auto", border: "2px solid currentColor", "border-top-color": "transparent" })
        .attrs({ "aria-hidden": "true", "data-k-motion": "spin" }).toProps(),
    });
  }
  // Screen readers only announce changes inside an element that was already there.
  if (label) emit("span", { ...HIDDEN.attr("role", "status").toProps(), text: loading ? label : "" });
};

/** Not a composable, so an ordinary button does not cost an extra scope. */
const emitButton = (p: PressProps, look: ModifierChain, content: Content): void => {
  const { onClick, enabled = true, type = "button", loading } = p;
  let modifier = look;
  if (loading !== undefined) modifier = modifier.position("relative");
  if (loading) modifier = modifier.css({ cursor: "progress" }).attrs({ "aria-disabled": "true", "aria-busy": "true" });
  const m = modifier.then(p.modifier).toProps();
  const click = loading ? (e: Event) => e.preventDefault() : onClick && (() => onClick());
  emit("button", {
    ...m,
    attrs: { type, disabled: !enabled, ...m.attrs },
    on: { ...m.on, ...(click && { click }) },
  }, loading === undefined ? content : () => busyContent(loading, p.loadingLabel, content));
};

/** The content with an icon before or after it. */
export const withIcons = (p: Pick<ButtonProps, "leadingIcon" | "trailingIcon">, content: Content): Content => {
  const { leadingIcon, trailingIcon } = p;
  if (!leadingIcon && !trailingIcon) return content;
  return () => {
    leadingIcon?.();
    content();
    trailingIcon?.();
  };
};

/** For a button that goes to another page, use LinkButton. */
export const Button = (props: ButtonProps, content: Content): void =>
  emitButton(props, ButtonDefaults.modifier(props.variant, props.enabled, props.size), withIcons(props, content));

export type IconButtonVariant = "standard" | "filled" | "tonal" | "outlined";
export interface IconButtonProps extends PressProps {
  /** Required, because icons have no text. */
  contentDescription: string;
  variant?: IconButtonVariant;
  /** Width and height in px, or a name: 36, 44, or 56. Below 44 the touch area stays 44. */
  size?: ButtonSize | number;
}
const ICON_SIZE: Record<ButtonSize, number> = { small: 36, medium: 44, large: 56 };

export const IconButton = (props: IconButtonProps, content: Content): void => {
  const { variant = "standard", size = "medium" } = props;
  const standard = variant === "standard";
  const side = typeof size === "number" ? size : ICON_SIZE[size];
  let look = ButtonDefaults.modifier(standard ? "text" : variant, props.enabled).size(side).padding(0);
  if (standard || variant === "outlined") look = look.color("inherit");
  if (side !== 44) look = look.heightIn({ min: side }).css({ "flex-shrink": "0" });
  if (side < 44) look = look.then(touchTarget());
  emitButton(props, look.semantics(props.contentDescription), content);
};
