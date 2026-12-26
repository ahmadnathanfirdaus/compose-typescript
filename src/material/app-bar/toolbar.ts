import { Element, Modifier, widgetCss, type Content, type ModifierChain, type WithTag } from "../../framework.ts";
import { splitArgs } from "../../building-blocks/index.ts";
import { slotLook, type SlotDefaults } from "../layout/slot.ts";
import { lookFor } from "../look/customize.ts";
import { spacing } from "../theme/theme.ts";

export interface ToolbarDefaults extends SlotDefaults {
  /** 56px high, 48px on a phone held sideways, and 64px from "sm" on. "dense" is always 48px. Default: "regular" */
  variant?: "regular" | "dense";
  /** No room at the left and right. */
  disableGutters?: boolean;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { toolbar: ToolbarDefaults }
}
export interface ToolbarProps extends WithTag, ToolbarDefaults {}
interface ToolbarWidget {
  (props?: ToolbarProps, content?: Content): void;
  (content: Content): void;
}

/** Internal: how high a Toolbar is, as a variable for everything that has to start below an app bar. */
export const BAR_HEIGHT = "--m-bar-height";
const useHeightCss = widgetCss("material-toolbar", ["@media (orientation:landscape){[data-m-bar-height]{--m-bar-phone:48px}}"]);
/** Internal: sets that variable. */
export const barHeight = (variant: "regular" | "dense" = "regular"): ModifierChain => {
  if (variant === "dense") return Modifier.css({ [BAR_HEIGHT]: "48px" });
  useHeightCss();
  return Modifier.attr("data-m-bar-height", "").css({ [BAR_HEIGHT]: "var(--m-bar-phone,56px)" }).sm((at) => at.css({ [BAR_HEIGHT]: "64px" }));
};

/**
 * One row of an AppBar, with everything in the middle of its height. An empty one keeps the content of a page from starting below a
 * fixed bar: `Toolbar()`.
 */
export const Toolbar: ToolbarWidget = (a: ToolbarProps | Content = {}, b?: Content): void => {
  const [props, content] = splitArgs(a, b);
  const p = { ...props, ...lookFor("toolbar", props) };
  let m = Modifier.css({ position: "relative", display: "flex", "align-items": "center", "min-height": `var(${BAR_HEIGHT})` }).then(barHeight(p.variant));
  if (!p.disableGutters) m = m.padding({ horizontal: spacing(2) }).sm((at) => at.padding({ horizontal: spacing(3) }));
  Element(p.as ?? "div", { modifier: slotLook(m, p).overrideWith(p.modifier) }, content);
};
