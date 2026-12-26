import { BasicPopup, Modifier, type Content, type PopupAnchor, type WithModifier } from "../../framework.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { paperModifier } from "../paper/paper.ts";
import type { Elevation } from "../theme/shadows.ts";
import { growFromAnchor, partsOf, type PopoverPlacement } from "./grow-from-anchor.ts";

export type { PopoverPlacement } from "./grow-from-anchor.ts";
export interface PopoverDefaults extends Look<"container" | "content" | "border"> {
  /** Where it goes when there is room, or else to the other side. Default: "bottom-start" */
  placement?: PopoverPlacement;
  /** Room between it and what it belongs to, in px. Default: 0 */
  gap?: number;
  /** How far it is above the page, 0 to 24. Default: 8 */
  elevation?: Elevation;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { popover: PopoverDefaults }
}
export interface PopoverProps extends WithModifier, PopoverDefaults {
  /** Whether it is there. The app keeps it, and changes it in `onDismissRequest`. */
  open: boolean;
  /** Escape or a press outside. */
  onDismissRequest: () => void;
  /** Its name for screen readers. */
  contentDescription: string;
  /** An element, or a point `{ x, y }` in the window. Default: the element around it */
  anchor?: PopupAnchor;
  /** "none" for one that only informs: the focus stays where it is. Default: "dialog", for something with controls */
  focus?: "dialog" | "none";
  /** In px. More than that scrolls. */
  maxHeight?: number;
}

/**
 * Paper with any content next to an element, above everything else. Put it into a Box together with the button that opens it:
 *
 *   Box({ modifier: Modifier.position("relative").width("fit-content") }, () => {
 *     Button({ onClick: () => { open.value = true; } }, () => Typography("Filter"));
 *     Popover({ open: open.value, onDismissRequest: () => { open.value = false; }, contentDescription: "Filter" }, () => Filters());
 *   });
 *
 * The page stays usable, and a press outside closes it. Without paper, as with the Popper of Material UI, take BasicPopup from
 * `compose-typescript`: it has the same place, and no look and no animation.
 */
export const Popover = (props: PopoverProps, content: Content): void => {
  const p = { ...props, ...lookFor("popover", props) };
  const { side, align } = partsOf(p.placement ?? "bottom-start");
  const look = paperModifier({ elevation: p.elevation ?? 8, colors: p.colors }).then(Modifier.css({ "min-width": "16px", "min-height": "16px", "max-width": "calc(100vw - 32px)" }));
  BasicPopup({
    expanded: p.open, onDismissRequest: p.onDismissRequest, label: p.contentDescription, anchor: p.anchor, focus: p.focus, maxHeight: p.maxHeight, side, align, gap: p.gap ?? 0, ...growFromAnchor(align),
    modifier: look.overrideWith(lookModifier(p)).overrideWith(p.modifier),
  }, content);
};
