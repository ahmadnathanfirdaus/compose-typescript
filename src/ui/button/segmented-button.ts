import type { Content } from "../../runtime/composer.ts";
import { CompositionLocalProvider, compositionLocalOf } from "../../runtime/composition-local.ts";
import { Modifier } from "../../style/modifier.ts";
import { focusGroup } from "../../style/modifier/focus.ts";
import { Colors, Shapes } from "../../style/theme.ts";
import { Pressable } from "../content/pressable.ts";
import { stateLayer } from "../content/state-layer.ts";
import { Element, type WithModifier } from "../element.ts";
import { Icon } from "../media/media.ts";

const LocalSingleChoice = compositionLocalOf<boolean>(() => {
  throw new Error("SegmentedButton has to be inside a SingleChoiceSegmentedButtonRow or a MultiChoiceSegmentedButtonRow.");
});

export interface SegmentedButtonRowProps extends WithModifier {
  /** What is being chosen, e.g. "View". */
  label: string;
}
const row = (single: boolean, p: SegmentedButtonRowProps, content: Content): void => {
  Element("div", {
    // The gap shows the background, which makes the lines between the segments.
    modifier: Modifier.css({ display: "inline-grid", "grid-auto-flow": "column", "grid-auto-columns": "minmax(0, 1fr)", gap: "1px", "max-width": "100%" })
      .background(Colors.outline).border(1, Colors.outline).clip(Shapes.full)
      .semantics({ role: single ? "radiogroup" : "group", label: p.label })
      .then(focusGroup({ selectOnFocus: single })).then(p.modifier),
  }, () => CompositionLocalProvider([LocalSingleChoice.provides(single)], content));
};
/** Exactly one of two to five choices. */
export const SingleChoiceSegmentedButtonRow = (p: SegmentedButtonRowProps, content: Content): void => row(true, p, content);
/** Any number of two to five choices. */
export const MultiChoiceSegmentedButtonRow = (p: SegmentedButtonRowProps, content: Content): void => row(false, p, content);

export interface SegmentedButtonProps extends WithModifier {
  selected: boolean;
  onClick: () => void;
  enabled?: boolean;
  /** Replaces the check mark that shows while selected. Pass an empty function for none. */
  icon?: Content;
  contentDescription?: string;
}
export const SegmentedButton = (p: SegmentedButtonProps, content: Content): void => {
  const { selected, enabled = true } = p;
  const state = LocalSingleChoice.current ? { role: "radio", "aria-checked": String(selected) } : { "aria-pressed": String(selected) };
  Pressable({
    onClick: p.onClick, enabled, contentDescription: p.contentDescription,
    modifier: Modifier
      .css({ display: "flex", "align-items": "center", "justify-content": "center", gap: "8px", "font-weight": "500", "min-width": "0" })
      .heightIn({ min: 44 }).padding({ horizontal: 14, vertical: 8 })
      .background(selected ? Colors.primaryContainer : Colors.surface)
      .color(!enabled ? Colors.muted : selected ? Colors.onPrimaryContainer : Colors.onSurface)
      .then(stateLayer(enabled))
      // The row cuts off what sticks out, so the focus ring goes inside.
      .focus((m) => m.css({ "outline-offset": "-3px" }))
      .attrs(state).then(p.modifier),
  }, () => {
    if (p.icon) p.icon();
    else if (selected) Icon("M5 12.5l4.5 4.5L19 7.5", { size: 18 });
    content();
  });
};
