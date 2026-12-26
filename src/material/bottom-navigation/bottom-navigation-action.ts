import { Element, Modifier, rememberIsCurrentPath, type Content, type ModifierChain } from "../../framework.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { emitPressable, type PressableProps, type WithRipple } from "../press/pressable.ts";
import { Colors, createTransition, TextStyles, Transitions } from "../theme/theme.ts";
import { contrastTextOn } from "../theme/tones.ts";
import { LocalBottomNavigation } from "./bottom-navigation.ts";

/** `selected` is the color of the one that is open. */
export interface BottomNavigationActionDefaults extends Look<"container" | "content" | "selected", "label">, WithRipple {
  /** Default: what the bar says */
  showLabel?: boolean;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { bottomNavigationAction: BottomNavigationActionDefaults }
}
export interface BottomNavigationActionProps extends PressableProps, BottomNavigationActionDefaults {
  /** The words below the icon. Without room for them, they still name it for screen readers. */
  label: string;
  /** Above the words. */
  icon: Content;
  /** Its name in the bar. Default: `href`, or else the label */
  value?: string;
}

const lookOf = ({ colors = {} }: BottomNavigationActionProps, isSelected: boolean, hasLabel: boolean): ModifierChain => {
  const { container, content = container && contrastTextOn(container), selected } = colors;
  let m = Modifier.css({ "flex-direction": "column", flex: "1", "min-width": "80px", "max-width": "168px", "box-sizing": "border-box", padding: "0 12px", "outline-offset": "-2px" })
    .color(isSelected ? selected ?? content ?? Colors.primaryText : content ?? Colors.textSecondary).transition(createTransition(["color", "padding-top"], { duration: "short" }));
  // The icon is in the middle of the bar until its label shows.
  if (!hasLabel) m = m.css({ "padding-top": "14px" });
  if (container) m = m.css({ "background-color": container });
  return m;
};
const labelLook = (isSelected: boolean, hasLabel: boolean): ModifierChain => {
  const time = (property: string) => `${property} ${Transitions.shorter} ease${hasLabel ? ` calc(${Transitions.shorter} / 2)` : ""}`;
  return Modifier.css({ "font-family": TextStyles.caption.fontFamily!, "font-size": isSelected ? "0.875rem" : "0.75rem", "line-height": "normal", "letter-spacing": "normal", opacity: hasLabel ? "1" : "0" }).transition([time("font-size"), time("opacity")].join(", "));
};

/** One page of a BottomNavigation: a link with `href`, or a button that sets the `value` of the bar. */
export const BottomNavigationAction = (props: BottomNavigationActionProps): void => {
  const p: BottomNavigationActionProps = { ...props, ...lookFor("bottomNavigationAction", props) };
  const bar = LocalBottomNavigation.current;
  const { href, label, icon, value = href ?? label } = p;
  const followsAddress = rememberIsCurrentPath(href ?? "");
  const isSelected = bar.value === undefined ? href !== undefined && followsAddress : bar.value === value;
  const hasLabel = isSelected || (p.showLabel ?? bar.showLabels ?? false);
  const says = Modifier.attrs({ "aria-current": isSelected ? (href === undefined ? "true" : "page") : href === undefined ? undefined : "false" });
  const onClick = () => {
    if (!isSelected) bar.onValueChange?.(value);
    return p.onClick?.();
  };
  emitPressable({ ...p, onClick }, lookOf(p, isSelected, hasLabel).then(says).overrideWith(lookModifier(p)), () => {
    icon();
    Element("span", { modifier: labelLook(isSelected, hasLabel).overrideWith(p.parts?.label), text: label });
  }, { centered: true });
};
