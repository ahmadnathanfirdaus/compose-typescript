import { Modifier, px, widgetCss, type ModifierChain } from "../../framework.ts";
import { textCss } from "../../building-blocks/index.ts";
import type { Look } from "../look/customize.ts";
import { sunken } from "../look/relief.ts";
import { asText, readableOn } from "../theme/color-from-accent.ts";
import { Colors, Motion, Shapes, Sizes } from "../theme/theme.ts";

/** Next to a switch, a checkbox, or a radio button: the first line of the text stays level with it, also when there are more. */
export const choiceRow = Modifier
  .css({ display: "inline-flex", "align-items": "flex-start", gap: "10px", cursor: "pointer" })
  .heightIn({ min: Sizes.row }).padding({ vertical: `max(0px, (${Sizes.row} - 1lh) / 2)` });
/** For something of that height in a choiceRow. */
export const onFirstLine = (height: string): ModifierChain => Modifier.css({ "flex-shrink": "0", "margin-top": `calc((1lh - ${height}) / 2)` });

/** Breaks inside a word only when nothing else helps, so a row with several of them does not squeeze the words. */
export const choiceText = Modifier.css({ "overflow-wrap": "break-word", "min-width": "0" });

/** The text and the padding go to the row, which is all that people see of the component. Its corners belong to the control. */
export const rowLook = ({ textStyle, contentPadding, colors }: Look<"label">, enabled = true): ModifierChain => {
  let m = choiceRow;
  if (!enabled) m = m.css({ cursor: "not-allowed", opacity: "0.5" });
  if (colors?.label) m = m.color(colors.label);
  if (textStyle) m = m.css(textCss({ style: textStyle }));
  return contentPadding === undefined ? m : m.overrideWith(Modifier.padding(contentPadding));
};

/**
 * `container` is the empty box, `selected` the box while it is on, and `selectedContent` the tick or the dot in it. `border`
 * counts for both.
 */
export type ChoiceColors = "container" | "selected" | "selectedContent" | "border" | "label" | "error";

const SIDE = `max(18px, ${Sizes.control} / 2)`;
export const boxLook = ({ shape = Shapes.extraSmall, colors = {} }: Look<ChoiceColors> = {}, enabled = true): ModifierChain => {
  const { selected } = colors;
  // The accent alone is often too light to show where the box is. Its color for text never is.
  const on = Modifier.background(selected ?? Colors.primary).border(1, colors.border ?? (selected ? asText(selected) : Colors.primaryText));
  let m = Modifier.size(SIDE).margin(0).then(onFirstLine(SIDE)).css({ appearance: "none", display: "grid", "place-items": "center", cursor: "inherit" })
    .then(sunken(colors.container, px(shape))).border(1, colors.border ?? Colors.controlOutline).color(colors.selectedContent ?? (selected ? readableOn(selected) : Colors.onPrimary))
    .transition(`background-color ${Motion.fast} ease-out, border-color ${Motion.fast} ease-out`)
    .checked((c) => c.then(on)).indeterminate((c) => c.then(on));
  if (!enabled) m = m.shadow("none");
  else if (!colors.border) m = m.hover((h) => h.css({ "border-color": Colors.muted }));
  return m.attr("data-k-mark", "");
};
/** For a checkbox without anything of its own. Needs useMarkCss(). */
export const choiceInput = boxLook();

// Drawn with borders, because contrast themes take backgrounds away.
export const useMarkCss = widgetCss("choice-mark", [
  '[data-k-mark]::before{content:"";scale:0;border:0 solid currentColor}',
  `[data-k-mark]:is(:checked,:indeterminate:not([type=radio]))::before{scale:1;transition:scale ${Motion.fast} ${Motion.standard}}`,
  "[type=checkbox][data-k-mark]::before{width:52%;height:29%;border-width:0 0 2.5px 2.5px;rotate:-45deg;translate:0 -18%}",
  "[type=checkbox][data-k-mark]:indeterminate::before{width:50%;height:0;border-width:0 0 2.5px;rotate:none;translate:none}",
  "[type=radio][data-k-mark]::before{border-width:4px;border-radius:50%}",
]);

/** For a control that people draw next to its input: the ring of the focus goes to the element after the input. */
export const useNextRingCss = widgetCss("ring-next", [
  "[data-k-ring-next]:focus-visible{outline:none}[data-k-ring-next]:focus-visible+*{outline:2px solid var(--k-ring,CanvasText);outline-offset:2px}",
]);
