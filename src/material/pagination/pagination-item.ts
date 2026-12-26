import { BasicPage, compositionLocalOf, Element, mix, Modifier, touchTarget, widgetCss, type Content, type ModifierChain, type PageStep, type Size, type WithModifier } from "../../framework.ts";
import { CHEVRON_LEFT, CHEVRON_RIGHT, FIRST_PAGE, LAST_PAGE } from "../icon/glyphs.ts";
import { ICON_SIZE, SvgIcon } from "../icon/svg-icon.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { forcedEdge } from "../look/forced-edge.ts";
import type { WithRipple } from "../press/pressable.ts";
import { ripple } from "../press/ripple.ts";
import { colorRole, type ColorName } from "../theme/color-roles.ts";
import { Colors, createTransition, Shape, denseHeight } from "../theme/theme.ts";
import { contrastTextOn, darkToneOf, lightDark, tintOf } from "../theme/tones.ts";
import { InheritText } from "../typography/inherited-text.ts";
import { variantModifier } from "../typography/typography.ts";

export type PaginationSize = "small" | "medium" | "large";
/** `selected` is the area of the page that is open, and `selectedContent` its number. */
export interface PaginationItemDefaults extends Look<"container" | "content" | "border" | "selected" | "selectedContent", "icon">, WithRipple {
  /** "outlined" has a line around every item. Default: "text" */
  variant?: "text" | "outlined";
  /** Round, with the corners of a button, or any CSS length. Default: "circular" */
  shape?: "circular" | "rounded" | Size;
  /** 26, 32, or 40px. Default: "medium" */
  size?: PaginationSize;
  /** Of the page that is open. Default: "standard", a gray */
  color?: "standard" | ColorName;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { paginationItem: PaginationItemDefaults }
}

const SIZES = {
  small: { height: 26, room: 4, gap: 1, fontSize: undefined, icon: "1.125rem" }, medium: { height: 32, room: 6, gap: 3, fontSize: undefined, icon: "1.25rem" },
  large: { height: 40, room: 10, gap: 3, fontSize: "0.9375rem", icon: "1.375rem" },
};
/** Internal: arrows point the other way in right-to-left languages. */
export const useArrowCss = widgetCss("material-pagination", ["[data-m-page-arrow]:dir(rtl){scale:-1 1}"]);

const baseOf = ({ size = "medium" }: PaginationItemDefaults): ModifierChain => {
  const { height, room, gap, fontSize } = SIZES[size];
  const m = variantModifier("body2").css({ "text-align": "center", "box-sizing": "border-box", "min-width": `${height}px`, "border-radius": `${height / 2}px`, padding: `0 ${room}px`, margin: `0 ${gap}px` });
  return fontSize ? m.css({ "font-size": fontSize }) : m;
};

interface Face {
  container: string;
  content: string;
  over: string;
  border?: string;
}
const LINE = lightDark("rgb(0 0 0/.23)", "rgb(255 255 255/.23)");
const faceOf = ({ variant = "text", color = "standard", colors = {} }: PaginationItemDefaults, isSelected: boolean): Face => {
  const border = colors.border ?? (variant === "outlined" ? LINE : undefined);
  const { container, content = container ? contrastTextOn(container) : Colors.textPrimary, selected, selectedContent } = colors;
  if (!isSelected) return { container: container ?? "transparent", content, over: container ? darkToneOf(container) : Colors.actionHover, border };
  if (selected) return { container: selected, content: selectedContent ?? contrastTextOn(selected), over: darkToneOf(selected), border };
  if (color === "standard") return { container: Colors.actionSelected, content: selectedContent ?? content, over: lightDark("rgb(0 0 0/.12)", "rgb(255 255 255/.24)"), border };
  const { main, contrastText, dark, text } = colorRole(color);
  if (variant === "text") return { container: main, content: selectedContent ?? contrastText, over: dark, border };
  return { container: tintOf(text, "activated"), content: selectedContent ?? text, over: lightDark(mix(text, 24, "transparent"), mix(text, 36, "transparent")), border: colors.border ?? tintOf(text, "line") };
};
const cornerOf = ({ shape }: PaginationItemDefaults): Size | undefined => (shape === "circular" ? undefined : shape === "rounded" ? Shape.borderRadius : shape);

const lookOf = (p: PaginationItemDefaults, isSelected: boolean): ModifierChain => {
  const { size = "medium" } = p;
  const { container, content, over, border } = faceOf(p, isSelected);
  // In a contrast theme only the line tells which one is open.
  let m = baseOf(p).then(isSelected ? forcedEdge() : undefined).css({
    display: "inline-flex", "vertical-align": "middle", "align-items": "center", "justify-content": "center", position: "relative", height: `max(24px, ${denseHeight(SIZES[size].height)})`, cursor: "pointer", "user-select": "none", "-webkit-user-select": "none", "background-color": container,
  }).color(content).transition(createTransition(["color", "background-color"], { duration: "short" })).hover((at) => at.css({ "background-color": over })).focus((at) => at.css({ "background-color": isSelected || p.colors?.container ? over : Colors.actionFocus }))
    // The one that is open is still told apart while all of them are switched off.
    .disabled((at) => (isSelected ? at.color(Colors.actionDisabled).css({ cursor: "default", "background-color": Colors.actionSelected, "border-color": Colors.actionDisabledBackground }) : at.css({ cursor: "default", opacity: "0.38", "background-color": container })));
  if (border) m = m.border(1, border);
  if (!p.disableRipple) m = m.then(ripple({ pulses: false }));
  return m.then(touchTarget()).overrideWith(lookModifier({ ...p, shape: cornerOf(p) }));
};

/** What a Pagination says to its items. */
export interface ItemsState {
  page: number;
  enabled: boolean;
  labelOf: (to: number | PageStep, isSelected: boolean) => string;
}
export const LocalItems = compositionLocalOf<ItemsState>(() => {
  throw new Error("PaginationItem has to be inside a Pagination.");
});

export interface PaginationItemProps extends WithModifier, PaginationItemDefaults {
  /** A page, a step from the one that is open, or "gap" for pages that are left out. */
  to: number | PageStep | "gap";
}
const ARROWS: Record<PageStep, string> = { first: FIRST_PAGE, previous: CHEVRON_LEFT, next: CHEVRON_RIGHT, last: LAST_PAGE };

/** One place of a Pagination: a number, an arrow, or three dots. With content it shows something else, such as another icon. */
export const PaginationItem = (props: PaginationItemProps, content?: Content): void => {
  const p = { ...props, ...lookFor("paginationItem", props) };
  const { to, size = "medium" } = p;
  const { page, enabled, labelOf } = LocalItems.current;
  useArrowCss();
  if (to === "gap") {
    const m = baseOf(p).color(p.colors?.content ?? Colors.textPrimary).css({ display: "inline-block", ...(!enabled && { opacity: "0.38" }) });
    return Element("li", { attrs: { "aria-hidden": "true" } }, () => Element("span", { modifier: m.overrideWith(lookModifier({ textStyle: p.textStyle })).overrideWith(p.modifier), text: "…" }));
  }
  const isSelected = to === page;
  BasicPage({ to, label: labelOf(to, isSelected), modifier: lookOf(p, isSelected).overrideWith(p.modifier) }, () => {
    if (content) InheritText(content);
    else if (typeof to === "number") Element("span", { text: String(to) });
    else {
      const m = Modifier.css({ display: "inline-flex", margin: "0 -8px", [ICON_SIZE]: SIZES[size].icon }).attr("data-m-page-arrow", "");
      Element("span", { modifier: m.overrideWith(p.parts?.icon) }, () => SvgIcon(ARROWS[to]));
    }
  });
};
