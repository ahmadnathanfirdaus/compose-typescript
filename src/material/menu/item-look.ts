import { CompositionLocalProvider, Element, mix, Modifier, widgetCss, type Content, type ModifierChain, type WithModifier } from "../../framework.ts";
import { CHECK, CHEVRON_RIGHT } from "../icon/glyphs.ts";
import { ICON_SIZE, SvgIcon } from "../icon/svg-icon.ts";
import { LocalList } from "../list/local-list.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import type { WithRipple } from "../press/pressable.ts";
import { ripple } from "../press/ripple.ts";
import { Colors, denseHeight } from "../theme/theme.ts";
import { contrastTextOn, darkToneOf, lightDark, tintOf } from "../theme/tones.ts";
import { InheritText } from "../typography/inherited-text.ts";
import { Typography, variantModifier } from "../typography/typography.ts";

/** `selected` is the color that the chosen item has a tint of. For all kinds of items, also those with a mark and those that open another menu. */
export interface MenuItemDefaults extends Look<"container" | "content" | "border" | "selected", "check" | "hint" | "arrow">, WithRipple {
  /** Lower, with smaller text. The menu can say it for all items. */
  dense?: boolean;
  /** A line below it. */
  divider?: boolean;
  /** No room at the left and right. */
  disableGutters?: boolean;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { menuItem: MenuItemDefaults }
}
/** What every kind of item has. */
export interface MenuItemOptions extends WithModifier, MenuItemDefaults {
  /** false for one that cannot be chosen now. */
  enabled?: boolean;
  /** At the end, for the keys that do the same, e.g. "Ctrl+S". The app handles the keys itself. */
  hint?: string;
}

const ITEM = "data-m-menu-item";
const useItemCss = widgetCss("material-menu-item", [
  // A line between two items keeps its distance.
  `[${ITEM}]:has(+hr){margin-bottom:8px}hr+[${ITEM}],hr+[role=none]>[${ITEM}],hr+[role=group]{margin-top:8px}[role=none]:has(+hr)>[${ITEM}]{margin-bottom:8px}`,
  "[data-m-menu-arrow]>svg:dir(rtl){scale:-1 1}",
]);

/** Internal: what the theme and the component say. */
export const itemOptions = <P extends MenuItemOptions>(props: P): P => ({ ...props, ...lookFor("menuItem", props) });

/** Internal: the look of an item. */
export const itemModifier = (p: MenuItemOptions, isSelected = false): ModifierChain => {
  useItemCss();
  const { colors = {}, enabled = true, dense = LocalList.current.dense } = p;
  const { container, content = container && contrastTextOn(container), selected: accent = Colors.primaryText } = colors;
  const hasLine = p.divider || colors.border !== undefined;
  const over = container ? darkToneOf(container) : Colors.actionHover;
  const [rest, hovered, focused] = isSelected
    ? [tintOf(accent, "selected"), tintOf(accent, "activated"), lightDark(mix(accent, 20, "transparent"), mix(accent, 28, "transparent"))]
    : [container ?? "transparent", over, container ? over : Colors.actionFocus];
  let m = variantModifier(dense ? "body2" : "body1").css({
    display: "flex", "justify-content": "flex-start", "align-items": "center", position: "relative", width: "100%", "box-sizing": "border-box", "white-space": "nowrap", cursor: enabled ? "pointer" : "default",
    "user-select": "none", "-webkit-user-select": "none", "background-color": rest, "outline-offset": "-2px", "min-height": denseHeight(dense ? 32 : 48, 2),
  }).padding({ vertical: 6, horizontal: p.disableGutters ? 0 : 16 }).attr(ITEM, "");
  if (dense) m = m.css({ [ICON_SIZE]: "1.25rem" });
  else m = m.sm((at) => at.css({ "min-height": hasLine ? `calc(${denseHeight(36, 2)} + 1px)` : denseHeight(36, 2) }));
  if (content) m = m.color(content);
  if (hasLine) m = m.css({ "border-bottom": `1px solid ${colors.border ?? Colors.divider}`, "background-clip": "padding-box" });
  if (enabled) m = m.hover((at) => at.css({ "background-color": hovered })).focus((at) => at.css({ "background-color": focused }));
  else m = m.alpha(0.38);
  if (!p.disableRipple && enabled) m = m.then(ripple({ pulses: false }));
  return m.overrideWith(lookModifier(p)).overrideWith(p.modifier);
};

export interface ItemMarks {
  /** Room for a mark at the start, and whether it is there. */
  checked?: boolean;
  /** It opens another menu. */
  opens?: boolean;
}
/** Internal: what is in an item. */
export const itemContent = (p: MenuItemOptions, content: Content, { checked, opens }: ItemMarks = {}): Content => () => {
  const { parts = {}, hint } = p;
  const quiet = p.colors?.content ?? (p.colors?.container ? "inherit" : Colors.textSecondary);
  // The room for the mark is always there, so the texts of a group line up.
  if (checked !== undefined) {
    const room = Modifier.css({ display: "inline-flex", "min-width": "36px", "flex-shrink": "0", visibility: checked ? "visible" : "hidden" }).color(quiet);
    Element("span", { modifier: room.overrideWith(parts.check) }, () => SvgIcon(CHECK, { fontSize: "small" }));
  }
  CompositionLocalProvider([LocalList.provides({ ...LocalList.current, isMenu: true })], () => InheritText(content));
  const atEnd = Modifier.css({ "margin-inline-start": "auto", "padding-inline-start": "24px", "flex-shrink": "0" });
  if (hint) Typography(hint, { variant: "body2", as: "span", color: quiet, modifier: atEnd.overrideWith(parts.hint) });
  if (opens) {
    Element("span", { modifier: atEnd.css({ display: "inline-flex", "margin-inline-end": "-8px" }).color(quiet).attr("data-m-menu-arrow", "").overrideWith(parts.arrow) }, () => SvgIcon(CHEVRON_RIGHT, { fontSize: "small" }));
  }
};
