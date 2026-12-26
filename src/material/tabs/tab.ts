import { BasicTab, Element, Modifier, rememberIsCurrentPath, type Content, type ModifierChain } from "../../framework.ts";
import { forcedShape } from "../../building-blocks/index.ts";
import { ICON_SIZE } from "../icon/svg-icon.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { emitPressable, type PressableProps, type WithRipple } from "../press/pressable.ts";
import { ripple } from "../press/ripple.ts";
import { colorRole } from "../theme/color-roles.ts";
import { Colors, denseHeight } from "../theme/theme.ts";
import { InheritText } from "../typography/inherited-text.ts";
import { variantModifier } from "../typography/typography.ts";
import { LocalTabsScope, type TabsScope } from "./local-tabs.ts";
import { movesFromLastTab } from "./moving-indicator.ts";

/** `selected` is the color of the open one. */
export interface TabDefaults extends Look<"container" | "content" | "selected", "icon">, WithRipple {
  /** Default: "top" */
  iconPosition?: "top" | "bottom" | "start" | "end";
  /** Smaller text, for labels with two lines. */
  wrapped?: boolean;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { tab: TabDefaults }
}
export interface TabProps extends Omit<PressableProps, "type" | "loading" | "loadingLabel">, TabDefaults {
  /** Its name, which is the `value` of the Tabs while it is open. Default: `href`, or else the label */
  value?: string;
  /** Leave it out for one with only an icon, and say `contentDescription`. */
  label?: string | Content;
  /** Next to the label, or alone. */
  icon?: Content;
}

const colorOf = ({ colors = {} }: TabDefaults, scope: TabsScope, isSelected: boolean): string => {
  const { textColor, colors: all } = scope;
  const content = colors.content ?? all.content;
  if (isSelected) return colors.selected ?? all.selected ?? (textColor === "inherit" ? content ?? "inherit" : colorRole(textColor).text);
  return content ?? (textColor === "inherit" ? "inherit" : Colors.textSecondary);
};
const FLOW = { top: "column", bottom: "column", start: "row", end: "row" } as const;

const lookOf = (p: TabProps, scope: TabsScope, isSelected: boolean): ModifierChain => {
  const { iconPosition = "top", icon, label, wrapped, colors } = p;
  const hasBoth = icon !== undefined && label !== undefined;
  const isQuiet = scope.textColor === "inherit" && !isSelected && !(colors?.content ?? scope.colors.content);
  let m = variantModifier("button").css({
    display: "inline-flex", "align-items": "center", "justify-content": "center", position: "relative", "box-sizing": "border-box", "max-width": "360px", "min-width": "90px", "min-height": denseHeight(hasBoth ? 72 : 48, 2), "flex-shrink": "0",
    padding: hasBoth ? "9px 16px" : "12px 16px", "white-space": "normal", "text-align": "center", "line-height": "1.25", cursor: "pointer", "user-select": "none", "-webkit-user-select": "none", "outline-offset": "-2px",
    ...(label !== undefined && { "flex-direction": FLOW[iconPosition] }), "background-color": colors?.container ?? "transparent",
  }).color(colorOf(p, scope, isSelected));
  if (isQuiet) m = m.alpha(0.6);
  if (scope.isFullWidth) m = m.css({ "flex-shrink": "1", "flex-grow": "1", "flex-basis": "0", "max-width": "none" });
  if (wrapped) m = m.css({ "font-size": "0.75rem" });
  m = m.disabled((at) => (scope.textColor === "inherit" ? at.css({ cursor: "default", opacity: "0.38" }) : at.color(Colors.textDisabled).css({ cursor: "default" })));
  return m.overrideWith(lookModifier(p));
};

const ROOM = { top: { bottom: 6 }, bottom: { top: 6 }, start: { right: 8 }, end: { left: 8 } } as const;

/** The icon, the label, and the line below the open one. */
const inside = (p: TabProps, scope: TabsScope, isSelected: boolean): Content => () => {
  const { icon, label, iconPosition = "top", parts = {} } = p;
  const Icon = () => {
    if (!icon) return;
    let m = Modifier.css({ display: "inline-flex", [ICON_SIZE]: "1.5rem" });
    if (label !== undefined) m = m.margin(ROOM[iconPosition]);
    Element("span", { modifier: m.overrideWith(parts.icon) }, icon);
  };
  const isFirst = iconPosition === "top" || iconPosition === "start";
  if (isFirst) Icon();
  if (typeof label === "string") Element("span", { text: label });
  else if (label) InheritText(label);
  if (!isFirst) Icon();
  if (!isSelected) return;
  const place: Record<string, string> = scope.isVertical ? { "inset-block": "0", "inset-inline-end": "0", width: "2px" } : { "inset-inline-start": "0", bottom: "0", width: "100%", height: "2px" };
  const line = Modifier.css({ position: "absolute", "z-index": "1", "pointer-events": "none", ...place, "background-color": scope.colors.indicator ?? colorRole(scope.indicatorColor).text }).then(movesFromLastTab()).then(forcedShape("fill"));
  Element("span", { modifier: line.overrideWith(scope.indicator), attrs: { "aria-hidden": "true" } });
};

/**
 * One tab of Tabs: `Tab({ value: "photos", label: "Photos", icon: () => PhotoIcon() })`. In Tabs with `as: "nav"` it is a link and needs
 * an `href`.
 */
export const Tab = (props: TabProps): void => {
  const p = { ...props, ...lookFor("tab", props) };
  const scope = LocalTabsScope.current;
  const { href, label, enabled, contentDescription, value = href ?? (typeof label === "string" ? label : "") } = p;
  const isCurrentPage = rememberIsCurrentPath(href ?? "", true);
  if (scope.isNavigation) {
    const isSelected = scope.value === undefined ? href !== undefined && isCurrentPage : scope.value === value;
    // The address alone could say that several are open: "/a?tab=b" is also in "/a".
    const says = Modifier.attrs({ "aria-current": isSelected ? "page" : "false", "data-k-current": isSelected ? "" : undefined });
    return emitPressable({ ...p, contentDescription }, lookOf(p, scope, isSelected).then(says), inside(p, scope, isSelected));
  }
  const isSelected = scope.value === value;
  let m = lookOf(p, scope, isSelected);
  if (!p.disableRipple) m = m.then(ripple());
  if (p.onClick) m = m.on("click", () => p.onClick?.());
  BasicTab({ id: value, enabled, contentDescription, modifier: m.overrideWith(p.modifier) }, inside(p, scope, isSelected));
};
