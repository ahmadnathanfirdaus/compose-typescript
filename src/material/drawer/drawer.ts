import {
  BasicDismissibleNavigationDrawer, BasicModalNavigationDrawer, Element, Modifier, px, widgetCss, type Content, type ModifierChain, type Size, type WithModifier,
} from "../../framework.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { paperModifier } from "../paper/paper.ts";
import type { Elevation } from "../theme/shadows.ts";
import { Colors, createTransition, Transitions, ZIndex } from "../theme/theme.ts";

/** "start" and "end" follow the reading direction. */
export type DrawerAnchor = "start" | "end" | "top" | "bottom";
/** `border` is the line between it and the page, for one that is part of the page. `backdrop` is the color of the shade behind a temporary one. */
export interface DrawerDefaults extends Look<"container" | "content" | "border" | "backdrop"> {
  /**
   * "temporary" lies above the page, for phones. "persistent" is next to the content, which gets narrower while it is open. "permanent"
   * is always there. "mini" leaves a strip with the icons while it is closed. Default: "temporary"
   */
  variant?: "temporary" | "persistent" | "permanent" | "mini";
  /** The edge that it belongs to. A mini one can only be at the start or the end. Default: "start" */
  anchor?: DrawerAnchor;
  /** How wide it is at the start and the end. Default: 240 */
  width?: Size;
  /** How wide a mini one is while it is closed. Default: 57, which has the icons of a List in its middle */
  miniWidth?: Size;
  /** How far a temporary one is above the page, 0 to 24. Default: 16 */
  elevation?: Elevation;
  /** No shade behind a temporary one. The page still cannot be used. */
  hideBackdrop?: boolean;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { drawer: DrawerDefaults }
}
export interface DrawerProps extends WithModifier, DrawerDefaults {
  /** Its name for screen readers, e.g. "Main menu". */
  contentDescription: string;
  /** Says nothing for a permanent one. Set `aria-expanded` on the button that changes it. */
  open?: boolean;
  /** For a temporary one: Escape, a press next to it, and following a link in it. */
  onDismissRequest?: () => void;
}

/** Where a drawer next to the content begins, so it stays below an app bar over the whole width. A Scaffold sets it. */
export const DRAWER_TOP = "--m-drawer-top";
const LINES = { start: "border-inline-end", end: "border-inline-start", top: "border-bottom", bottom: "border-top" } as const;
const isAtSide = (anchor: DrawerAnchor): anchor is "start" | "end" => anchor === "start" || anchor === "end";

const paperOf = (p: DrawerDefaults): ModifierChain => {
  const { anchor = "start", variant = "temporary", colors = {} } = p;
  const { border, backdrop, ...rest } = colors;
  const isTemporary = variant === "temporary";
  const m = paperModifier({ elevation: isTemporary ? p.elevation ?? 16 : 0, square: true, colors: rest }).css({ display: "flex", "flex-direction": "column", "overflow-y": "auto", "overscroll-behavior": "contain", "box-sizing": "border-box",
    // Its slide is said in a lower layer, and paper would move its shadow instead.
    transition: "revert-layer",
  });
  return isTemporary && !border ? m : m.css({ [LINES[anchor]]: `1px solid ${border ?? Colors.divider}` });
};
/** It stays in view while the page scrolls next to it, and scrolls by itself. */
const besidePage = (anchor: DrawerAnchor = "start"): ModifierChain => Modifier.css({ order: anchor === "end" ? "1" : "0", position: "sticky", top: `var(${DRAWER_TOP},0px)`, height: `calc(100dvh - var(${DRAWER_TOP},0px))`, "align-self": "flex-start", "flex-shrink": "0", "z-index": ZIndex.drawer });

const TemporaryDrawer = (p: DrawerProps, content: Content): void => {
  const { open = false, anchor = "start", width = 240, colors, hideBackdrop } = p;
  const isSide = isAtSide(anchor);
  // A closed <dialog> has to be gone, for the keyboard too.
  let m = paperOf(p).css({ display: open ? "flex" : "none", border: "0", padding: "0", "max-width": "100%", "max-height": "100dvh", ...(isSide && { height: "100dvh" }) }).then(isSide ? Modifier.width(width) : Modifier.css({ width: "100%" }));
  if (colors?.border) m = m.css({ [LINES[anchor]]: `1px solid ${colors.border}` });
  BasicModalNavigationDrawer({
    open, onDismissRequest: () => p.onDismissRequest?.(), label: p.contentDescription, side: anchor, scrim: hideBackdrop ? "transparent" : colors?.backdrop ?? "rgb(0 0 0/.5)",
    duration: open ? Transitions.enteringScreen : Transitions.leavingScreen, easing: open ? Transitions.easeOut : Transitions.sharp, modifier: m.overrideWith(lookModifier(p)).overrideWith(p.modifier),
  }, content);
};

const useMiniCss = widgetCss("material-mini-drawer", [
  // What comes after the icon of a row would be cut off in the middle of a letter. Screen readers still say it.
  `[data-m-mini] :is(a,button)>*+*{transition:${createTransition("opacity", { duration: "shorter" })}}[data-m-mini=closed] :is(a,button)>*+*{opacity:0}`,
]);
const MiniDrawer = (p: DrawerProps, content: Content): void => {
  const { open = false, width = 240, miniWidth = 57 } = p;
  useMiniCss();
  const speed = createTransition("width", { duration: open ? "enteringScreen" : "leavingScreen", easing: "sharp" });
  const m = paperOf(p).then(besidePage(p.anchor)).css({ "overflow-x": "hidden", "white-space": "nowrap" }).width(open ? width : miniWidth).transition(speed).attr("data-m-mini", open ? "open" : "closed");
  Element("nav", { modifier: m.semantics(p.contentDescription).overrideWith(lookModifier(p)).overrideWith(p.modifier) }, content);
};

/** At the top or the bottom of the page. The height of its content is not known, so a row of a grid opens. Closed, it is still on the page. */
const RowDrawer = (p: DrawerProps, content: Content): void => {
  const { variant, anchor = "start", open = false, contentPadding, ...look } = p;
  const isOpen = open || variant === "permanent";
  const speed = createTransition(["grid-template-rows", "visibility", "border-width"], { duration: isOpen ? "enteringScreen" : "leavingScreen", easing: isOpen ? "easeOut" : "sharp" });
  let m = paperOf(p).css({ display: "grid", "grid-template-columns": "minmax(0,1fr)", "grid-template-rows": isOpen ? "1fr" : "0fr", visibility: isOpen ? "visible" : "hidden", width: "100%", "max-height": "100dvh" }).transition(speed);
  if (!isOpen) m = m.css({ "border-width": "0" });
  Element("nav", { modifier: m.semantics(p.contentDescription).overrideWith(lookModifier(look)).overrideWith(p.modifier) }, () => {
    Element("div", { modifier: Modifier.css({ "min-height": "0", overflow: isOpen ? "auto" : "hidden" }) }, () => Element("div", { modifier: lookModifier({ contentPadding }) }, content));
  });
};

/**
 * A menu at an edge of the screen. A temporary one lies above the page, and following a link in it closes it:
 *
 *   Drawer({ open: isOpen.value, onDismissRequest: () => { isOpen.value = false; }, contentDescription: "Main menu" }, () => {
 *     List({ as: "div" }, () => ListItemButton({ href: "/inbox" }, () => { ListItemIcon(() => InboxIcon()); ListItemText("Inbox"); }));
 *   });
 *
 * The other variants belong into a Row together with the content, or into a Scaffold. In all of them the links are in the exported HTML,
 * and while it is closed, nobody comes to them with the keyboard or a screen reader. Only the strip of a mini one can always be used.
 */
export const Drawer = (props: DrawerProps, content: Content): void => {
  const p = { ...props, ...lookFor("drawer", props) };
  const { variant = "temporary", anchor = "start", open = false, width = 240 } = p;
  if (variant === "temporary") return TemporaryDrawer(p, content);
  if (variant === "mini") return MiniDrawer(p, content);
  if (!isAtSide(anchor)) return RowDrawer(p, content);
  const m = paperOf(p).then(besidePage(anchor));
  if (variant === "permanent") return Element("nav", { modifier: m.width(width).semantics(p.contentDescription).overrideWith(lookModifier(p)).overrideWith(p.modifier) }, content);
  BasicDismissibleNavigationDrawer({
    open, label: p.contentDescription, width: px(width), side: anchor, duration: open ? Transitions.enteringScreen : Transitions.leavingScreen, easing: open ? Transitions.easeOut : Transitions.sharp,
    modifier: m.overrideWith(lookModifier(p)).overrideWith(p.modifier),
  }, content);
};
