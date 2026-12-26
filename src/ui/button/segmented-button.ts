import {
  CompositionLocalProvider, compositionLocalOf, Modifier, px, touchTarget, focusGroup, Element, Icon, type Content, type WithModifier,
} from "../../framework.ts";
import { textCss } from "../../building-blocks/index.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { tray, trayKey } from "../look/relief.ts";
import { Shapes, Sizes, Typography } from "../theme/theme.ts";
import { Pressable } from "../content/pressable.ts";

/** `shape` is that of the tray. The keys in it take a corner that fits. */
export interface SegmentedButtonRowLook extends Look<"container"> {}
/** `selected` is the key that stands out, with `edge` as its side. */
export interface SegmentedButtonLook extends Look<"content" | "selected" | "selectedContent" | "edge", "icon"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks {
    /** SingleChoiceSegmentedButtonRow and MultiChoiceSegmentedButtonRow. */
    segmentedButtonRow: SegmentedButtonRowLook;
    segmentedButton: SegmentedButtonLook;
  }
}

/** The corner of the keys, next to the tray around them. */
const LocalCorner = compositionLocalOf<string>(() => Shapes.small);
const LocalSingleChoice = compositionLocalOf<boolean>(() => {
  throw new Error("SegmentedButton has to be inside a SingleChoiceSegmentedButtonRow or a MultiChoiceSegmentedButtonRow.");
});

export interface SegmentedButtonRowProps extends WithModifier, SegmentedButtonRowLook {
  /** What is being chosen, e.g. "View". */
  label: string;
}
const row = (single: boolean, props: SegmentedButtonRowProps, content: Content): void => {
  const p = { ...props, ...lookFor("segmentedButtonRow", props) };
  const corner = p.shape === undefined ? Shapes.small : `max(0px, ${px(p.shape)} - 3px)`;
  Element("div", {
    // Short words keep their width when there is little room, so a long one is the first to break.
    modifier: Modifier.css({ display: "inline-grid", "grid-auto-flow": "column", "grid-auto-columns": "auto", gap: "3px", "max-width": "100%" })
      .heightIn({ min: Sizes.control }).then(tray(p.colors?.container, p.shape)).overrideWith(lookModifier({ contentPadding: p.contentPadding, textStyle: p.textStyle }))
      .semantics({ role: single ? "radiogroup" : "group", label: p.label })
      .then(focusGroup({ selectOnFocus: single })).overrideWith(p.modifier),
  }, () => CompositionLocalProvider([LocalSingleChoice.provides(single), LocalCorner.provides(corner)], content));
};
/** Exactly one of two to five choices. */
export const SingleChoiceSegmentedButtonRow = (p: SegmentedButtonRowProps, content: Content): void => row(true, p, content);
/** Any number of two to five choices. */
export const MultiChoiceSegmentedButtonRow = (p: SegmentedButtonRowProps, content: Content): void => row(false, p, content);

export interface SegmentedButtonProps extends WithModifier, SegmentedButtonLook {
  selected: boolean;
  onClick: () => void;
  enabled?: boolean;
  /** Replaces the check mark that shows while selected. Pass an empty function for none. */
  icon?: Content;
  contentDescription?: string;
}
/** One choice in a segmented row. */
export const SegmentedButton = (props: SegmentedButtonProps, content: Content): void => {
  const p = { ...props, ...lookFor("segmentedButton", props) };
  const { selected, enabled = true, colors = {} } = p;
  const state = LocalSingleChoice.current ? { role: "radio", "aria-checked": String(selected) } : { "aria-pressed": String(selected) };
  const look = trayKey({ selected, color: colors.selected, contentColor: colors.selectedContent, edge: colors.edge, shape: LocalCorner.current });
  Pressable({
    onClick: p.onClick, enabled, contentDescription: p.contentDescription,
    modifier: Modifier
      .css({ display: "flex", "align-items": "center", "justify-content": "center", gap: "6px", "min-width": "0", "text-align": "center", "overflow-wrap": "anywhere" })
      .css(textCss({ style: Typography.label })).padding({ horizontal: 10, vertical: 4 })
      .then(look).then(!selected && colors.content ? Modifier.color(colors.content) : undefined).then(touchTarget())
      .overrideWith(lookModifier(p)).attrs(state).overrideWith(p.modifier),
  }, () => {
    if (p.icon) p.icon();
    else if (selected) Icon("M5 12.5l4.5 4.5L19 7.5", { size: 18, modifier: Modifier.css({ "flex-shrink": "0" }).overrideWith(p.parts?.icon) });
    content();
  });
};
