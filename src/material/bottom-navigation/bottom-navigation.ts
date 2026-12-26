import { compositionLocalOf, CompositionLocalProvider, Element, Modifier, type Content, type WithModifier } from "../../framework.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { Colors } from "../theme/theme.ts";
import { contrastTextOn } from "../theme/tones.ts";

export interface BottomNavigationDefaults extends Look<"container" | "content" | "border"> {
  /** Shows the labels of all actions. Otherwise only the chosen one has one, and the others keep theirs for screen readers. */
  showLabels?: boolean;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { bottomNavigation: BottomNavigationDefaults }
}
export interface BottomNavigationProps extends WithModifier, BottomNavigationDefaults {
  /** What it leads to, for screen readers, e.g. "Main pages". */
  contentDescription: string;
  /** The `value` of the action that is open. Actions with an `href` follow the address, so they need none. */
  value?: string;
  /** Runs with the `value` of an action that is not open yet, when it is pressed. */
  onValueChange?: (value: string) => void;
}

/** What the bar says to its actions. */
interface BarState extends Pick<BottomNavigationProps, "value" | "onValueChange" | "showLabels"> {}
export const LocalBottomNavigation = compositionLocalOf<BarState>(() => ({}));

/**
 * Three to five main pages at the bottom of a phone:
 *
 *   BottomNavigation({ contentDescription: "Main pages" }, () => {
 *     BottomNavigationAction({ label: "Home", icon: () => HomeIcon(), href: "/" });
 *     BottomNavigationAction({ label: "Friends", icon: () => PeopleIcon(), href: "/friends" });
 *   });
 *
 * A Scaffold keeps it at the bottom of the screen, as `bottomBar`.
 */
export const BottomNavigation = (props: BottomNavigationProps, content: Content): void => {
  const p = { ...props, ...lookFor("bottomNavigation", props) };
  const { container = Colors.backgroundPaper, content: color = p.colors?.container && contrastTextOn(p.colors.container), border } = p.colors ?? {};
  let m = Modifier.css({ display: "flex", "justify-content": "center", height: "calc(56px + env(safe-area-inset-bottom))", "background-color": container }).padding({ bottom: "env(safe-area-inset-bottom)" });
  if (color) m = m.color(color);
  if (border) m = m.css({ "border-top": `1px solid ${border}` });
  Element("nav", { modifier: m.semantics(p.contentDescription).overrideWith(lookModifier(p)).overrideWith(p.modifier) }, () => {
    CompositionLocalProvider([LocalBottomNavigation.provides({ value: p.value, onValueChange: p.onValueChange, showLabels: p.showLabels })], content);
  });
};
