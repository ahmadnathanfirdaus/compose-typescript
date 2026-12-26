import { Modifier, Element, type Content, type ModifierChain, type Size, type WithTag } from "../../framework.ts";
import { useForcedColors, selectedAttribute, splitArgs, type ContainerWidget } from "../../building-blocks/index.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { Colors, type Elevation } from "../theme/theme.ts";
import { contentColorFor } from "./content-color.ts";
import { shadowOf } from "./elevation.ts";
import { Pressable, type PressableProps } from "./pressable.ts";
import { stateLayer } from "./state-layer.ts";

export interface BorderStroke {
  width?: Size;
  color: string;
}
export interface SurfaceLook extends Look<"container" | "content" | "border"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { surface: SurfaceLook }
}
export interface SurfaceProps extends WithTag, Omit<PressableProps, "modifier">, SurfaceLook {
  /** The same as `colors.container`. */
  color?: string;
  /** Follows from `color` when that is a theme color. */
  contentColor?: string;
  border?: BorderStroke;
  shadowElevation?: Elevation;
  /** For a surface that is one of several choices, or that stays pressed. */
  selected?: boolean;
  /** ARIA role together with onClick: "button" (the default), "radio", "checkbox", "option". */
  role?: string;
}

/** Internal: what `color`, `contentColor`, `border`, and `colors` say together. */
export const surfaceColors = ({ color, contentColor, border, colors = {} }: SurfaceProps, fallback: string) => {
  const container = colors.container ?? color ?? fallback;
  const line = colors.border ?? border?.color;
  return { container, content: colors.content ?? contentColor ?? contentColorFor(container), border: line ? { width: border?.width ?? 1, color: line } : undefined };
};

const lookOf = (p: SurfaceProps): ModifierChain => {
  const { container, content, border } = surfaceColors(p, Colors.surface);
  const shadow = shadowOf(p.shadowElevation);
  let m = Modifier.background(container);
  if (content) m = m.color(content);
  if (border) m = m.border(border.width, border.color);
  if (shadow) m = m.shadow(shadow);
  return p.href === undefined && !p.onClick ? m : m.then(stateLayer(p.enabled, shadow)).alpha(p.enabled === false ? 0.5 : 1);
};

const INTERACTIVE = "a[href],button,input,select,textarea,summary,label,[role=button],[tabindex]";
/** true when the click was meant for a control inside, such as a like button on a clickable card. */
const isForInnerControl = (e: MouseEvent): boolean => {
  const inner = (e.target as Element | null)?.closest(INTERACTIVE);
  return Boolean(inner) && inner !== e.currentTarget && (e.currentTarget as Element).contains(inner!);
};

/** Internal: a plain element, a button, or a link with this look. Not a composable, so Card costs no extra scope. */
export const emitSurface = (p: SurfaceProps, look: ModifierChain, content?: Content): void => {
  const { href, onClick, enabled = true, selected, role = "button", contentDescription: label } = p;
  if (href === undefined && !onClick) {
    Element(p.as ?? "div", { modifier: look.attrs({ "aria-label": label }).overrideWith(p.modifier) }, content);
    return;
  }
  if (href !== undefined) {
    const current = selected ? Modifier.attr("aria-current", "true") : undefined;
    Pressable({ href, newTab: p.newTab, onClick, enabled, contentDescription: label, modifier: Modifier.css({ display: "block" }).then(look).then(current).overrideWith(p.modifier) }, content!);
    return;
  }
  const click = onClick!;
  if (selected !== undefined) useForcedColors();
  let action = Modifier.clickable(click, { enabled, role }).attrs({ "aria-label": label });
  if (enabled) action = action.on("click", (e: MouseEvent) => { if (!isForInnerControl(e)) click(); });
  if (selected !== undefined) action = action.attr(selectedAttribute(role), String(selected));
  Element(p.as ?? "div", { modifier: action.then(look).overrideWith(p.modifier) }, content);
};

/**
 * A plane with a color, a shape, and a height. With onClick it acts as a button, with href it is a link. It answers with a tint and
 * does not stand out, so take a Card where people should see that something can be pressed.
 * A link cannot contain other links or buttons. A surface with onClick can, but screen readers may skip them, because
 * nothing inside a button counts as a control. Put a real button next to the clickable part where you can.
 */
export const Surface: ContainerWidget<SurfaceProps> = (a: SurfaceProps | Content, b?: Content): void => {
  const [given, content] = splitArgs(a, b);
  const p = { ...given, ...lookFor("surface", given) };
  emitSurface(p, lookOf(p).overrideWith(lookModifier(p)), content);
};
