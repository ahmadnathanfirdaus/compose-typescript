import { useForcedColors } from "../../style/forced-colors.ts";
import type { Content } from "../../runtime/composer.ts";
import { Modifier, type ModifierChain, type Size } from "../../style/modifier.ts";
import { selectedAttribute } from "../../style/modifier/semantics.ts";
import { Colors } from "../../style/theme.ts";
import { Element, splitArgs, type ContainerWidget, type WithTag } from "../element.ts";
import { contentColorFor } from "./content-color.ts";
import { shadowOf, type Elevation } from "./elevation.ts";
import { Pressable, type PressableProps } from "./pressable.ts";
import { stateLayer } from "./state-layer.ts";

export interface BorderStroke {
  width?: Size;
  color: string;
}
export interface SurfaceProps extends WithTag, Omit<PressableProps, "modifier"> {
  color?: string;
  /** Follows from `color` when that is a theme color. */
  contentColor?: string;
  /** Corner size, e.g. Shapes.medium or 8. */
  shape?: Size;
  border?: BorderStroke;
  shadowElevation?: Elevation;
  /** For a surface that is one of several choices, or that stays pressed. */
  selected?: boolean;
  /** ARIA role together with onClick: "button" (the default), "radio", "checkbox", "option". */
  role?: string;
}

const lookOf = (p: SurfaceProps): ModifierChain => {
  const color = p.color ?? Colors.surface;
  const content = p.contentColor ?? contentColorFor(color);
  const shadow = shadowOf(p.shadowElevation);
  let m = Modifier.background(color);
  if (content) m = m.color(content);
  if (p.shape !== undefined) m = m.borderRadius(p.shape);
  if (p.border) m = m.border(p.border.width ?? 1, p.border.color);
  return shadow ? m.shadow(shadow) : m;
};

const INTERACTIVE = "a[href],button,input,select,textarea,summary,label,[role=button],[tabindex]";
/** true when the click was meant for a control inside, such as a like button on a clickable card. */
const isForInnerControl = (e: MouseEvent): boolean => {
  const inner = (e.target as Element | null)?.closest(INTERACTIVE);
  return Boolean(inner) && inner !== e.currentTarget && (e.currentTarget as Element).contains(inner!);
};

/**
 * A plane with a color, a shape, and a height. With onClick it acts as a button, with href it is a link.
 * A link cannot contain other links or buttons. A surface with onClick can, but screen readers may skip them, because
 * nothing inside a button counts as a control. Put a real button next to the clickable part where you can.
 */
export const Surface: ContainerWidget<SurfaceProps> = (a: SurfaceProps | Content, b?: Content): void => {
  const [p, content] = splitArgs(a, b);
  const { href, onClick, enabled = true, selected, role = "button", contentDescription: label } = p;
  const look = lookOf(p);
  if (href === undefined && !onClick) {
    Element(p.as ?? "div", { modifier: look.attrs({ "aria-label": label }).then(p.modifier) }, content);
    return;
  }
  const interactive = look.then(stateLayer(enabled, shadowOf(p.shadowElevation))).alpha(enabled ? 1 : 0.5);
  if (href !== undefined) {
    const current = selected ? Modifier.attr("aria-current", "true") : undefined;
    Pressable({ href, newTab: p.newTab, onClick, enabled, contentDescription: label, modifier: Modifier.css({ display: "block" }).then(interactive).then(current).then(p.modifier) }, content!);
    return;
  }
  const click = onClick!;
  if (selected !== undefined) useForcedColors();
  let action = Modifier.clickable(click, { enabled, role }).attrs({ "aria-label": label });
  if (enabled) action = action.on("click", (e: MouseEvent) => { if (!isForInnerControl(e)) click(); });
  if (selected !== undefined) action = action.attr(selectedAttribute(role), String(selected));
  Element(p.as ?? "div", { modifier: action.then(interactive).then(p.modifier) }, content);
};
