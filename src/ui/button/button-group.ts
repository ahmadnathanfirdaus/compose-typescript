import { widgetCss, Modifier, px, Element, type Content, type Size, type WithModifier } from "../../framework.ts";
import { Shapes, Spacing } from "../theme/theme.ts";

const CORNER = `calc(${Shapes.extraSmall} / 3)`;
const inner = (side: "start" | "end") => `border-start-${side}-radius:${CORNER}!important;border-end-${side}-radius:${CORNER}!important`;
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
      .css({ display: "flex", "align-items": "center", gap: px(p.gap ?? (p.connected ? 2 : Spacing.small)), "flex-wrap": p.connected ? "nowrap" : "wrap" })
      .semantics({ role: "group", label: p.label }).attrs({ "data-k-joined": p.connected ? "" : undefined }).then(p.modifier),
  }, content);
};
