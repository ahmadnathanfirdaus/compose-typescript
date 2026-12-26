import type { Content } from "../../runtime/composer.ts";
import { CompositionLocalProvider, compositionLocalOf } from "../../runtime/composition-local.ts";
import { Modifier } from "../../style/modifier.ts";
import { focusGroup } from "../../style/modifier/focus.ts";
import { Element, type WithModifier } from "../../foundation/element.ts";

/** Tells the BasicToggleButtons inside that exactly one of them is on. */
export const LocalIsOneOf = compositionLocalOf<boolean>(() => false);

export interface BasicToggleButtonGroupProps extends WithModifier {
  /** What is being chosen, e.g. "Alignment". */
  label: string;
  /**
   * "single" for exactly one: its buttons are radio buttons then, and the arrow keys choose. "multiple" for any number, and also for
   * one that can be switched off again, where the app switches the others off.
   */
  selection: "single" | "multiple";
  /** Which arrow keys move between the buttons. All of them by default. */
  orientation?: "horizontal" | "vertical" | "both";
}
/** BasicToggleButton()s that belong together, without a look: one stop for Tab, and arrow keys move between them. */
export const BasicToggleButtonGroup = (p: BasicToggleButtonGroupProps, content: Content): void => {
  const isSingle = p.selection === "single";
  Element("div", {
    modifier: Modifier.semantics({ role: isSingle ? "radiogroup" : "group", label: p.label })
      .then(focusGroup({ selectOnFocus: isSingle, ...(p.orientation && { orientation: p.orientation }) })).then(p.modifier),
  }, () => CompositionLocalProvider([LocalIsOneOf.provides(isSingle)], content));
};
