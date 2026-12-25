import { useForcedColors } from "../../style/forced-colors.ts";
import type { Content } from "../../runtime/composer.ts";
import { Link } from "../../router/link.ts";
import { widgetCss } from "../../style/css-registry.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { Element, type WithModifier } from "../element.ts";

/** Shared by everything that is either a button or a link. */
export interface PressableProps extends WithModifier {
  onClick?: () => void;
  /** Makes it a real link: it works without JavaScript and can be opened in a new tab. */
  href?: string;
  newTab?: boolean;
  enabled?: boolean;
  /** Name for screen readers when the content is not text, or not enough. */
  contentDescription?: string;
}

// In the lowest layer: as an atomic class, "padding" could win from the "padding-left" of the look on top of it.
const usePressableCss = widgetCss("pressable", [
  "[data-k-press]{padding:0;border:0;background:none;text-align:start;text-decoration:none}",
]);
/** Takes away what browsers give a button or link. Call it while composing. */
export const pressReset = (): ModifierChain => {
  usePressableCss();
  useForcedColors();
  return Modifier.attr("data-k-press", "");
};

/** Internal: a <button> or <a> without any look of its own. */
export const Pressable = (p: PressableProps, content: Content): void => {
  const { href, newTab, onClick, enabled = true, contentDescription } = p;
  const modifier = pressReset().color("inherit").then(p.modifier);
  if (href === undefined) {
    const named = Modifier.attrs({ "aria-label": contentDescription }).then(modifier);
    Element("button", { modifier: named, attrs: { type: "button", disabled: !enabled }, on: { click: () => onClick?.() } }, content);
  } else if (enabled) {
    Link({ href, newTab, onClick, contentDescription, modifier }, content);
  } else {
    // A link cannot be disabled. Without an address it does nothing and is skipped by Tab.
    Element("a", { modifier, attrs: { role: "link", "aria-disabled": "true", "aria-label": contentDescription } }, content);
  }
};
