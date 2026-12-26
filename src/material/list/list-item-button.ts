import { CompositionLocalProvider, Element, mix, Modifier, type Content, type ModifierChain } from "../../framework.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { emitPressable, type PressableProps, type WithRipple } from "../press/pressable.ts";
import { Colors, createTransition } from "../theme/theme.ts";
import { contrastTextOn, darkToneOf, lightDark, tintOf } from "../theme/tones.ts";
import { InheritText } from "../typography/inherited-text.ts";
import { ROOM_FOR_ACTION, rowModifier, type RowDefaults } from "./list-item.ts";
import { LocalList } from "./local-list.ts";

/** `selected` is the color that the chosen row has a tint of. */
export interface ListItemButtonDefaults extends Look<"container" | "content" | "border" | "selected", "expandIcon">, RowDefaults, WithRipple {}
declare module "../look/customize.ts" {
  interface MaterialComponents { listItemButton: ListItemButtonDefaults }
}
export interface ListItemButtonProps extends PressableProps, ListItemButtonDefaults {
  /** The one that is open, or was chosen. */
  selected?: boolean;
  /** For a row that opens something below it: whether that is open. Screen readers say it, and `expandIcon` turns. */
  expanded?: boolean;
  /** An arrow that points down, at the end of a row that opens something. */
  expandIcon?: Content;
}

const lookOf = (p: ListItemButtonProps, hasAction: boolean): ModifierChain => {
  const { colors = {}, selected } = p;
  const { container, content, selected: accent = Colors.primaryText } = colors;
  const over = container ? darkToneOf(container) : content ? tintOf(content, "hover") : Colors.actionHover;
  const [rest, hovered, focused] = selected
    ? [tintOf(accent, "selected"), tintOf(accent, "activated"), lightDark(mix(accent, 20, "transparent"), mix(accent, 28, "transparent"))]
    : [container ?? "transparent", over, container ? over : Colors.actionFocus];
  let m = rowModifier(p, colors).css({ flex: "1 1 auto", "min-width": "0", "background-color": rest })
    .transition(createTransition("background-color", { duration: "shortest" })).hover((at) => at.css({ "background-color": hovered })).focus((at) => at.css({ "background-color": focused, "outline-offset": "-2px" }));
  if (hasAction) m = m.css({ "padding-inline-end": ROOM_FOR_ACTION });
  if (content || container) m = m.color(content ?? contrastTextOn(container!));
  if (p.enabled === false) m = m.alpha(0.38);
  return m.overrideWith(lookModifier(p));
};

/**
 * A row that can be pressed, or with `href` a link. It fills a ListItem with `disablePadding`:
 *
 *   ListItem({ disablePadding: true }, () => ListItemButton({ onClick: open, selected: isOpen }, () => ListItemText("Drafts")));
 */
export const ListItemButton = (props: ListItemButtonProps, content: Content): void => {
  const p: ListItemButtonProps = { ...props, ...lookFor("listItemButton", props) };
  const list = LocalList.current;
  const { alignItems = "center", expanded, expandIcon, parts = {} } = p;
  const dense = p.dense || list.dense;
  const says = Modifier.attrs({ "aria-current": p.selected ? "true" : undefined, "aria-expanded": expanded === undefined ? undefined : String(expanded) });
  emitPressable(p, lookOf({ ...p, dense }, list.hasAction).then(says), () => {
    CompositionLocalProvider([LocalList.provides({ dense, alignItems, holdsItems: false, hasAction: false })], () => InheritText(content));
    if (!expandIcon) return;
    const turn = Modifier.css({ display: "inline-flex", "flex-shrink": "0", rotate: expanded ? "180deg" : "0deg" }).transition(createTransition("rotate", { duration: "shortest" }));
    Element("span", { modifier: turn.overrideWith(parts.expandIcon) }, expandIcon);
  });
};
