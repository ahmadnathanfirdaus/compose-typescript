import type { Content } from "../../runtime/composer.ts";
import { widgetCss } from "../../style/css-registry.ts";
import { Modifier, px, type Size } from "../../style/modifier.ts";
import { Shapes } from "../../style/theme.ts";
import { Element, type WithModifier } from "../element.ts";

const inner = (side: "start" | "end") => `border-start-${side}-radius:${Shapes.extraSmall}!important;border-end-${side}-radius:${Shapes.extraSmall}!important`;
/** Small corners where two buttons meet. Important, because it has to win from the corners the buttons bring themselves. */
export const useJoinedCss = widgetCss("joined-buttons", [
  `[data-k-joined]>:not(:first-child),[data-k-join=start]{${inner("start")}}`,
  `[data-k-joined]>:not(:last-child),[data-k-join=end]{${inner("end")}}`,
]);

export interface ButtonGroupProps extends WithModifier {
  /** What the buttons do together, for screen readers. */
  label?: string;
  /** Buttons that read as one control, almost touching. */
  connected?: boolean;
  gap?: Size;
}
/** Buttons that belong together. They wrap when there is no room, unless they are connected. */
export const ButtonGroup = (p: ButtonGroupProps, content: Content): void => {
  if (p.connected) useJoinedCss();
  Element("div", {
    modifier: Modifier
      .css({ display: "flex", "align-items": "center", gap: px(p.gap ?? (p.connected ? 2 : 8)), "flex-wrap": p.connected ? "nowrap" : "wrap" })
      .semantics({ role: "group", label: p.label }).attrs({ "data-k-joined": p.connected ? "" : undefined }).then(p.modifier),
  }, content);
};
