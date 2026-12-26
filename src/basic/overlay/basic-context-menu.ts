import { compositionLocalOf, CompositionLocalProvider } from "../../runtime/composition-local.ts";
import type { Content } from "../../runtime/composer.ts";
import { DisposableEffect } from "../../runtime/effects.ts";
import { remember, rememberElementRef, rememberUpdatedState } from "../../runtime/remember.ts";
import { mutableStateOf, type State } from "../../runtime/state.ts";
import { widgetCss } from "../../style/css-registry.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { Element, type WithTag } from "../../foundation/element.ts";
import type { ElementRef } from "../../host/types.ts";
import { BasicMenu } from "./basic-menu.ts";
import { contextMenuTrigger, itemAround, type NativeMenuPlace } from "./context-menu-trigger.ts";
import { holds } from "./holds.ts";
import type { Point } from "./popup-anchor.ts";
import type { PopupMotion } from "./popup-surface.ts";

/** What the menu is for. */
export interface ContextMenuTarget<T> {
  /** What contextMenuItem() said about the element that was pressed, or about one around it. */
  item: T;
  /** The innermost element that was pressed, or that had the focus. */
  element: HTMLElement;
  /** Items close the menu by themselves, while those with a check mark leave it open. */
  close: () => void;
}

export interface ContextMenuOptions extends WithTag {
  /** Name of the menu for screen readers. */
  label: string;
  /** false leaves everything to the browser, or to the area around this one. */
  enabled?: boolean;
  /**
   * Where the menu of the browser stays: in text "fields", which is the default, on "links", and on "images". Shift and a right
   * click always open that one.
   */
  allowNative?: readonly NativeMenuPlace[];
  /** Adds the items of the area around this one below its own. */
  includeOuter?: boolean;
}
/** With `onlyItems` the menu opens only on something that has a contextMenuItem(), so `item` is always there. */
export type ContextMenuContent<T> =
  | {
    /** Opens only on what has a contextMenuItem(), so `item` is always there. */
    onlyItems: true;
    /** Draws the items, for what was pressed. */
    menu: (target: ContextMenuTarget<T>) => void;
  }
  | { onlyItems?: false; menu: (target: ContextMenuTarget<T | undefined>) => void };

export interface BasicContextMenuOptions extends ContextMenuOptions, PopupMotion {
  /** For the menu. */
  menuModifier?: ModifierChain;
  /** In px. A longer menu scrolls. */
  maxHeight?: number;
  /** Between the own items and those of the area around it. */
  separator?: Content;
}
export type BasicContextMenuProps<T> = BasicContextMenuOptions & ContextMenuContent<T>;

interface Opened {
  element: HTMLElement;
  at: Point;
}
/** An area, as the ones inside of it see it. */
interface Area {
  ref: ElementRef;
  latest: State<BasicContextMenuProps<any>>;
  outer: Area | null;
}
const LocalContextMenu = compositionLocalOf<Area | null>(() => null);

const useContextMenuCss = widgetCss("context-menu", [
  // Holding a finger down would select text or open the menu of the system.
  "@media (pointer:coarse){[data-k-context-menu]{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}" +
    "[data-k-context-menu] :is(input,textarea,[contenteditable]){-webkit-user-select:text;user-select:text}" +
    "[data-k-context-menu~=links] a[href],[data-k-context-menu~=images] img{-webkit-touch-callout:default}}",
]);
const contents = Modifier.css({ display: "contents" });

const itemIn = (area: Area, from: Element): { element: HTMLElement; item: unknown } | null => (area.ref.current ? itemAround(from, area.ref.current) : null);
const hasMenu = (area: Area, from: Element): boolean => {
  const { enabled, onlyItems } = area.latest.value;
  return enabled !== false && (!onlyItems || itemIn(area, from) !== null);
};

/** The items of an area, and of those around it when they are wanted too. `element` is what was pressed, and `from` where the area begins to look. */
const Items = (area: Area, from: HTMLElement, element: HTMLElement, close: () => void): void => {
  const { menu, includeOuter, separator } = area.latest.value;
  menu({ item: itemIn(area, from)?.item, element, close });
  const { outer } = area;
  const start = area.ref.current?.parentElement;
  if (!includeOuter || !outer || !start || !hasMenu(outer, start)) return;
  if (separator) separator();
  else Element("div", { attrs: { role: "separator" } });
  Items(outer, start, element, close);
};

/**
 * An area with a menu of its own, without a look: right click, long press, the menu key, Shift+F10, and Ctrl+click on a Mac. One area
 * can serve a whole list, because the menu gets what was pressed:
 *
 *   BasicContextMenu<Message>({
 *     label: "Message", onlyItems: true, menu: ({ item }) => BasicMenuItem({ onClick: () => remove(item) }, () => BasicText("Delete")),
 *   }, () => { for (const m of messages) key(m.id, () => Row({ modifier: contextMenuItem(m) }, () => BasicText(m.text))); });
 *
 * Nobody sees that there is a menu, so offer the same actions in another place too. Of areas inside each other, the innermost wins.
 */
export const BasicContextMenu = <T>(p: BasicContextMenuProps<T>, content: Content): void => {
  useContextMenuCss();
  const opened = remember(() => mutableStateOf<Opened | null>(null));
  const kept = remember(() => ({ opened: null as Opened | null }));
  const ref = rememberElementRef();
  const latest = rememberUpdatedState<BasicContextMenuProps<any>>(p);
  const outer = LocalContextMenu.current;
  const area = remember(outer, (): Area => ({ ref, latest, outer }));
  const { allowNative = ["fields"], enabled } = p;
  const close = () => { opened.value = null; };

  const trigger = contextMenuTrigger({
    allowNative, canOpen: (element) => hasMenu(area, element), onOpen: (element, at) => { opened.value = { element, at }; },
  });
  Element(p.as ?? "div", {
    modifier: Modifier.attr("data-k-context-menu", allowNative.join(" ")).then(holds(ref)).then(enabled === false ? undefined : trigger).then(p.modifier),
  }, () => {
    CompositionLocalProvider([LocalContextMenu.provides(area)], content);

    const now = opened.value;
    // While it leaves, it still shows what it was opened for.
    if (now) kept.opened = now;
    const shown = kept.opened;
    if (!shown) return;
    // In a box of its own, because a button next to it would look like the one that opened it.
    Element("div", { modifier: contents, attrs: { "data-k-context-panel": "" }, on: { click: closeAfterChoice(close), contextmenu: (e) => e.preventDefault() } }, () => {
      BasicMenu({
        expanded: now !== null, onDismissRequest: close, label: p.label, anchor: shown.at, maxHeight: p.maxHeight, enter: p.enter, exit: p.exit, animationSpec: p.animationSpec,
        modifier: p.menuModifier,
      }, () => Items(area, shown.element, shown.element, close));
    });
  });
  // Shows which of many rows the menu is for.
  const row = opened.value && itemIn(area, opened.value.element)?.element;
  DisposableEffect(row, () => {
    row?.setAttribute("data-k-context-open", "");
    return () => row?.removeAttribute("data-k-context-open");
  });
};

const closeAfterChoice = (close: () => void) => (e: MouseEvent) => {
  if ((e.target as HTMLElement).closest("[role^=menuitem]")?.matches("[role=menuitem]:not([aria-haspopup])")) close();
};
