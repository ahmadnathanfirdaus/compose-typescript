import { BasicModalNavigationDrawer, Modifier, Element, type Content } from "../../framework.ts";
import { lookFor, type Look } from "../look/customize.ts";
import { roundOnFreeSide } from "../overlay/free-side.ts";
import { floatingLook, type FloatingColors } from "../overlay/popup-surface.ts";
import { Colors, Motion, Shapes, Spacing } from "../theme/theme.ts";
import type { DismissibleNavigationDrawerProps } from "./navigation-drawer.ts";

/** `shape` is for the corners in the page; the others are at the edge of the screen. */
export interface ModalNavigationDrawerLook extends Look<FloatingColors | "scrim"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { modalNavigationDrawer: ModalNavigationDrawerLook }
}

export interface ModalNavigationDrawerProps extends Omit<DismissibleNavigationDrawerProps, "colors" | "parts">, ModalNavigationDrawerLook {
  onDismissRequest: () => void;
}
/**
 * A menu on top of the page, for phones. Escape, a click next to it, and following a link close it.
 * Its links are in the exported HTML too.
 */
export const ModalNavigationDrawer = (props: ModalNavigationDrawerProps, content: Content): void => {
  const p = { ...props, ...lookFor("modalNavigationDrawer", props) };
  const { open, onDismissRequest, label, width = "min(320px, 86vw)" } = p;
  const { colors = {}, color, contentColor } = p;
  const own = { ...colors, ...(color && { container: color }), ...(contentColor && { content: contentColor }) };
  BasicModalNavigationDrawer({
    open, onDismissRequest, label, scrim: colors.scrim ?? Colors.scrim, duration: Motion.medium, easing: Motion.standard, modifier: Modifier.width(width),
  }, () => {
    Element("nav", {
      modifier: floatingLook({ ...p, colors: own, shape: undefined, contentPadding: undefined }).then(roundOnFreeSide("end", p.shape ?? Shapes.extraLarge))
        .fillMaxSize().css({ display: "flex", "flex-direction": "column", gap: "4px", "overflow-y": "auto" })
        .padding(p.contentPadding ?? { horizontal: Spacing.medium, top: "max(12px, env(safe-area-inset-top))", bottom: "max(12px, env(safe-area-inset-bottom))" })
        .semantics(label).overrideWith(p.modifier),
    }, content);
  });
};
