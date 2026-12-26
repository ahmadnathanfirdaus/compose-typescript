import type { ElementRef } from "../../host/types.ts";
import { flushSync, type Content } from "../../runtime/composer.ts";
import { CompositionLocalProvider, compositionLocalOf } from "../../runtime/composition-local.ts";
import { DisposableEffect } from "../../runtime/effects.ts";
import { remember, rememberId, rememberUpdatedState } from "../../runtime/remember.ts";
import type { State } from "../../runtime/state.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { Element, type WithModifier } from "../../foundation/element.ts";
import { pressReset } from "../choice/press-reset.ts";
import { isTopLayer, pushLayer } from "./layers.ts";
import { menuItems } from "./menu-keys.ts";

export type SpeedDialDirection = "up" | "down" | "start" | "end";
export interface SpeedDialState {
  isExpanded: boolean;
}
export interface BasicSpeedDialProps extends WithModifier {
  expanded: boolean;
  /** The mouse, a press, a key, or an action that was chosen. */
  onExpandedChange: (expanded: boolean) => void;
  /** What the button and its actions are for, e.g. "New". The button itself is only an icon. */
  label: string;
  /** Draws the button. */
  button: (state: SpeedDialState) => void;
  buttonModifier?: ModifierChain;
  /** Where the actions go. The first one is next to the button. */
  direction?: SpeedDialDirection;
  /** For the box around the actions. Leave the room to the button here, as padding, so the mouse can cross it. */
  listModifier?: ModifierChain;
  /** false needs a press. By default the mouse only has to be over the button. */
  opensOnHover?: boolean;
}

/** The mouse may leave for a moment on its way to an action. */
const CLOSE_DELAY = 200;

class SpeedDialController {
  readonly root: ElementRef = { current: null };
  /** The mouse opened it and closes it again. After a press it stays. */
  private byHover = false;
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor(private readonly latest: State<BasicSpeedDialProps>) {}

  private button(): HTMLElement | null | undefined { return this.root.current?.querySelector<HTMLElement>("[aria-haspopup=menu]"); }
  private actions(): HTMLElement[] {
    const menu = this.root.current?.querySelector<HTMLElement>("[role=menu]");
    return menu ? menuItems(menu) : [];
  }
  set(expanded: boolean, byHover = false): void {
    clearTimeout(this.timer);
    this.byHover = expanded && byHover;
    if (this.latest.value.expanded !== expanded) this.latest.value.onExpandedChange(expanded);
  }
  private closeAndReturn(): void {
    const list = this.root.current?.querySelector("[role=menu]");
    if (list?.contains(document.activeElement)) this.button()?.focus({ preventScroll: true });
    this.set(false);
  }
  /** Opens it for the keyboard, with the focus on the first action. */
  private enter(): void {
    this.set(true);
    flushSync();
    this.focus(this.actions()[0]);
  }
  /** With a transition of `visibility`, an action cannot have the focus until the first frame is over. */
  private focus(action: HTMLElement | undefined, tries = 5): void {
    if (!action || !this.latest.value.expanded) return;
    action.focus({ preventScroll: true });
    if (document.activeElement !== action && tries) requestAnimationFrame(() => this.focus(action, tries - 1));
  }

  /** While it is open. */
  listen(): () => void {
    const root = this.root.current!;
    const removeLayer = pushLayer(root);
    const controller = new AbortController();
    const { signal } = controller;
    // What the mouse has opened has to go with Escape as well, wherever the focus is.
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape" || e.isComposing || !isTopLayer(root)) return;
      e.preventDefault();
      e.stopPropagation();
      this.closeAndReturn();
    }, { signal, capture: true });
    document.addEventListener("pointerdown", (e) => { if (!root.contains(e.target as Node)) this.set(false); }, { signal });
    return () => {
      controller.abort();
      removeLayer();
    };
  }
  stop(): void { clearTimeout(this.timer); }

  press(e: MouseEvent): void {
    const { expanded } = this.latest.value;
    // A click without a pointer comes from Enter or Space.
    if (e.detail === 0 && (!expanded || this.byHover)) return this.enter();
    // The mouse has opened it on its way to the button, so this press means "open" and not "close".
    if (expanded && this.byHover) this.byHover = false;
    else this.set(!expanded);
  }
  readonly choose = (action: () => void) => (): void => {
    this.closeAndReturn();
    action();
  };

  readonly events = {
    pointerenter: (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || this.latest.value.opensOnHover === false) return;
      clearTimeout(this.timer);
      if (!this.latest.value.expanded) this.set(true, true);
    },
    pointerleave: (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !this.byHover) return;
      clearTimeout(this.timer);
      this.timer = setTimeout(() => { if (this.byHover) this.closeAndReturn(); }, CLOSE_DELAY);
    },
    focusout: (e: FocusEvent) => {
      const to = e.relatedTarget as Node | null;
      if (to && this.latest.value.expanded && !this.root.current?.contains(to)) this.set(false);
    },
    keydown: (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      const { direction = "up", expanded } = this.latest.value;
      const isRtl = getComputedStyle(this.root.current!).direction === "rtl";
      const [away, back] = { up: ["ArrowUp", "ArrowDown"], down: ["ArrowDown", "ArrowUp"], start: ["ArrowLeft", "ArrowRight"], end: ["ArrowRight", "ArrowLeft"] }[
        isRtl && direction === "start" ? "end" : isRtl && direction === "end" ? "start" : direction];
      const actions = this.actions();
      const at = expanded ? actions.indexOf(document.activeElement as HTMLElement) : -1;
      if (at < 0 && e.key === away) this.enter();
      else if (at < 0) return;
      else if (e.key === away) actions[Math.min(at + 1, actions.length - 1)].focus();
      else if (e.key === back) (actions[at - 1] ?? this.button())?.focus();
      else if (e.key === "Home") actions[0].focus();
      else if (e.key === "End") actions.at(-1)!.focus();
      else return;
      e.preventDefault();
    },
  };
}

interface Scope {
  controller: SpeedDialController;
  isExpanded: boolean;
}
const LocalSpeedDial = compositionLocalOf<Scope>(() => {
  throw new Error("BasicSpeedDialAction has to be inside a BasicSpeedDial.");
});

const LIST = Modifier.position("absolute").css({ display: "flex", "align-items": "center" });
const PLACES: Record<SpeedDialDirection, ModifierChain> = {
  up: LIST.css({ "inset-block-end": "100%", "inset-inline": "0", "flex-direction": "column-reverse" }),
  down: LIST.css({ "inset-block-start": "100%", "inset-inline": "0", "flex-direction": "column" }),
  start: LIST.css({ "inset-inline-end": "100%", "inset-block": "0", "flex-direction": "row-reverse" }),
  end: LIST.css({ "inset-inline-start": "100%", "inset-block": "0", "flex-direction": "row" }),
};

/**
 * A button that opens a few actions next to it, without a look: with the mouse over it, a press, Enter, or the arrow key that points to
 * them. Escape closes it. The actions are on the page all the time and invisible while it is closed, so they can come and go with a CSS
 * transition. Give `listModifier` one for `visibility` too, and they stay until it is over.
 *
 *   BasicSpeedDial({ expanded: open.value, onExpandedChange: (next) => (open.value = next), label: "New", button: () => Icon(PLUS) }, () => {
 *     BasicSpeedDialAction({ label: "Photo", onClick: addPhoto }, () => Icon(PHOTO));
 *   });
 */
export const BasicSpeedDial = (p: BasicSpeedDialProps, content: Content): void => {
  const { expanded, direction = "up" } = p;
  const latest = rememberUpdatedState(p);
  const controller = remember(() => new SpeedDialController(latest));
  const id = rememberId("speed-dial");
  Element("div", {
    ref: controller.root, modifier: Modifier.css({ position: "relative", display: "inline-grid" }).then(p.modifier), on: controller.events,
  }, () => {
    Element("button", {
      modifier: pressReset().then(p.buttonModifier),
      attrs: { type: "button", "aria-label": p.label, "aria-haspopup": "menu", "aria-expanded": String(expanded), "aria-controls": id },
      on: { click: (e) => controller.press(e) },
    }, () => p.button({ isExpanded: expanded }));
    Element("div", {
      modifier: PLACES[direction].css({ visibility: expanded ? "visible" : "hidden", "pointer-events": expanded ? "auto" : "none" }).then(p.listModifier),
      attrs: { role: "menu", id, "aria-label": p.label, "aria-orientation": direction === "start" || direction === "end" ? "horizontal" : null },
    }, () => CompositionLocalProvider([LocalSpeedDial.provides({ controller, isExpanded: expanded })], content));
  });
  DisposableEffect(expanded, () => (expanded ? controller.listen() : undefined));
  DisposableEffect(controller, () => () => controller.stop());
};

export interface BasicSpeedDialActionProps extends WithModifier {
  /** What it does. Show it next to the icon as well, or in a tooltip. */
  label: string;
  onClick: () => void;
  enabled?: boolean;
}
/** One action of a BasicSpeedDial. Choosing it closes the others. */
export const BasicSpeedDialAction = (p: BasicSpeedDialActionProps, content: (state: SpeedDialState) => void): void => {
  const { controller, isExpanded } = LocalSpeedDial.current;
  Element("button", {
    modifier: pressReset().then(p.modifier),
    attrs: { type: "button", role: "menuitem", tabindex: -1, "aria-label": p.label, disabled: p.enabled === false }, on: { click: controller.choose(() => p.onClick()) },
  }, () => content({ isExpanded }));
};
