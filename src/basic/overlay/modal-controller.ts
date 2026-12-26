import type { EnterTransition, ExitTransition } from "../../animation/enter-exit.ts";
import type { ElementRef } from "../../host/types.ts";
import { flushSync } from "../../runtime/composer.ts";
import type { State } from "../../runtime/state.ts";
import type { ModifierChain } from "../../style/modifier.ts";
import { canFocus, FOCUSABLE } from "../../style/modifier/focus.ts";
import type { WithModifier } from "../../foundation/element.ts";
import { addBackEntry } from "./back-entry.ts";
import { followKeyboard } from "./follow-keyboard.ts";
import { isInLayerAbove, isPressForLayerAbove, pushLayer } from "./layers.ts";
import { openerOf } from "./menu-keys.ts";
import { lockPageScroll } from "./page-scroll.ts";
import { AnimatedPart, Presence, type OverlaySpec } from "./presence.ts";

/** What every dialog and sheet has in common. */
export interface ModalProps extends WithModifier {
  /** Whether it is there. */
  open: boolean;
  /** Escape, a click outside, or the back button. Set `open` to false here, or ignore it to stay open. */
  onDismissRequest: () => void;
  /** false keeps it open on a click outside, e.g. for long forms. Escape still works. */
  dismissOnClickOutside?: boolean;
  /**
   * Adds a step to the browser history, so the back button of a phone closes this instead of leaving the page.
   * Chrome on Android does that by itself; other browsers do not.
   */
  closeOnBack?: boolean;
}

/** How one kind of dialog is built and behaves. */
export interface ModalParts {
  aria: Record<string, string | null | undefined>;
  /** For the <dialog> itself, which fills the screen. */
  dialog?: ModifierChain;
  /** Puts the panel in its place. */
  frame: ModifierChain;
  /** The part that moves. */
  panel: ModifierChain;
  /** An element inside the panel that gets the modifier of the caller. */
  surface?: ModifierChain;
  scrim?: ModifierChain;
  enter?: (panel: HTMLElement) => EnterTransition | undefined;
  exit?: (panel: HTMLElement) => ExitTransition | undefined;
  scrimEnter?: EnterTransition;
  scrimExit?: ExitTransition;
  animationSpec?: OverlaySpec;
  /** Leaves the page around it usable. */
  floats?: boolean;
  /** Only for one that floats: false leaves the focus on the page. */
  takesFocus?: boolean;
  /** Gets the focus when nothing inside asks for it with autofocus. The browser picks the first control otherwise. */
  initialFocus?: () => HTMLElement | null | undefined;
  /** false ignores Escape, clicks outside, and the back button, e.g. while something is being saved. */
  dismissible?: boolean;
  /** Return true when the key was handled. */
  onKeyEvent?: (event: KeyboardEvent) => boolean | void;
  /** Runs once it is on the page, before the first frame. The result runs when it closes. */
  onShown?: (panel: HTMLElement) => (() => void) | void;
}

/**
 * Runs the native <dialog>: the browser keeps the focus inside, makes the page behind it inert, and gives the focus
 * back to the opener. One that floats is a popover instead: on top as well, but the page stays usable.
 */
export class ModalController {
  readonly dialog: ElementRef<HTMLDialogElement> = { current: null };
  readonly presence = new Presence();
  readonly scrim = new AnimatedPart();
  readonly panel = new AnimatedPart();
  private showing = false;
  /** The pointer went down inside, so a click that ends outside is the end of selecting text. */
  private pressedInside = false;
  /** The pointer went down to close something on top of this. */
  private pressedForOther = false;

  constructor(private readonly latest: State<ModalProps & { parts: ModalParts }>) {}

  show(): () => void {
    const dialog = this.dialog.current!;
    const { parts, closeOnBack } = this.latest.value;
    this.showing = true;
    this.presence.stay();
    this.stopLeaving(dialog);
    // Safari scrolls the <dialog> to a control on a panel that is still coming in, and the panel jumps. This does not scroll.
    dialog.style.overflow = "clip";

    // Chosen from a menu, which is about to go. The focus has to come back to the button of that menu instead.
    const menu = document.activeElement?.closest("[role=menu]");
    if (menu && !menu.contains(dialog)) openerOf(menu)?.focus({ preventScroll: true });
    const close = parts.floats ? this.float(dialog) : this.block(dialog);
    const panel = this.panel.ref.current!;
    const stop = [pushLayer(dialog), followKeyboard(dialog), parts.onShown?.(panel)];
    if (!parts.floats || parts.takesFocus !== false) this.focusInside(dialog, panel);
    this.scrim.enter(parts.scrimEnter, parts.animationSpec);
    this.panel.enter(parts.enter?.(panel), parts.animationSpec);

    const onBack = () => {
      // The app may keep it open, and may ask something first. That question then has to lie on top of this entry.
      leaveHistory = addBackEntry(onBack);
      this.dismiss();
    };
    let leaveHistory = closeOnBack ? addBackEntry(onBack) : undefined;
    return () => {
      this.showing = false;
      for (const end of stop) end?.();
      leaveHistory?.();
      close();
      this.leave(dialog);
    };
  }

  private block(dialog: HTMLDialogElement): () => void {
    const unlockScroll = lockPageScroll();
    dialog.showModal();
    return () => {
      unlockScroll();
      dialog.close();
    };
  }

  private float(dialog: HTMLDialogElement): () => void {
    // Without a focus this is the whole page.
    const before = document.activeElement === document.body ? null : (document.activeElement as HTMLElement | null);
    const isPopover = typeof dialog.showPopover === "function";
    if (isPopover) {
      dialog.setAttribute("popover", "manual");
      dialog.showPopover();
    } else {
      dialog.show();
    }
    const controller = new AbortController();
    document.addEventListener("pointerdown", (e) => {
      const target = e.target as Node;
      const isOutside = !this.isInside(target) && !before?.contains(target) && !isInLayerAbove(dialog, target);
      if (this.latest.value.dismissOnClickOutside && isOutside && !isPressForLayerAbove(dialog)) this.dismiss();
    }, { signal: controller.signal, capture: true });
    return () => {
      controller.abort();
      if (dialog.contains(document.activeElement)) before?.focus({ preventScroll: true });
      if (!isPopover) dialog.close();
    };
  }

  private focusInside(dialog: HTMLDialogElement, panel: HTMLElement): void {
    const wanted = dialog.querySelector<HTMLElement>("[autofocus]") ?? this.latest.value.parts.initialFocus?.();
    if (wanted) return wanted.focus();
    // The browser has done the rest for a modal one, but Chrome stops at a panel that scrolls.
    const { activeElement } = document;
    if (dialog.contains(activeElement) && activeElement !== dialog && activeElement !== panel) return;
    const first = [...panel.querySelectorAll<HTMLElement>(FOCUSABLE)].find(canFocus);
    // A long text is read from its start, so a button at its end has to wait.
    if (first && first.getBoundingClientRect().bottom <= panel.getBoundingClientRect().bottom) first.focus({ preventScroll: true });
    else if (!dialog.contains(activeElement)) dialog.focus();
  }

  dismiss(): void {
    const { parts, onDismissRequest } = this.latest.value;
    if (parts.dismissible !== false) onDismissRequest();
  }

  readonly events = {
    // A file input inside sends "cancel" as well, when nothing was picked.
    cancel: (e: Event) => {
      if (e.target !== e.currentTarget) return;
      e.preventDefault();
      this.dismiss();
    },
    /** Browsers close a dialog by themselves when Escape is pressed twice, whatever the app says. */
    close: (e: Event) => {
      const dialog = this.dialog.current!;
      if (e.target !== dialog || !this.showing || dialog.open) return;
      this.dismiss();
      flushSync();
      if (this.showing && dialog.isConnected) dialog.showModal();
    },
    keydown: (e: KeyboardEvent) => {
      const { parts } = this.latest.value;
      if (e.defaultPrevented) return;
      if (parts.onKeyEvent?.(e)) return e.preventDefault();
      // The browser only knows Escape for a modal one.
      if (!parts.floats || e.key !== "Escape" || e.isComposing) return;
      e.preventDefault();
      this.dismiss();
    },
    pointerdown: (e: PointerEvent) => {
      this.pressedInside = this.isInside(e.target);
      this.pressedForOther = isPressForLayerAbove(this.dialog.current!);
    },
    click: (e: MouseEvent) => {
      const { pressedInside, pressedForOther } = this;
      this.pressedInside = this.pressedForOther = false;
      const { parts, dismissOnClickOutside } = this.latest.value;
      // What was clicked may have made room for something else already, such as a year for its months.
      const isGone = !(e.target as Node).isConnected;
      if (parts.floats || pressedInside || pressedForOther || isGone || this.isInside(e.target) || dismissOnClickOutside === false) return;
      this.dismiss();
    },
  };

  private isInside(target: EventTarget | null): boolean {
    return Boolean(this.panel.ref.current?.contains(target as Node));
  }

  /**
   * The dialog is closed at once, so the page can be used and has the focus. What fades out is a popover, which stays
   * on top without blocking anything.
   */
  private leave(dialog: HTMLDialogElement): void {
    const { parts } = this.latest.value;
    const exit = parts.exit?.(this.panel.ref.current!);
    if (typeof dialog.showPopover !== "function" || !dialog.isConnected || !(exit || parts.scrimExit)) {
      this.stopLeaving(dialog);
      return this.presence.remove();
    }
    dialog.inert = true;
    if (!dialog.hasAttribute("popover")) this.raise(dialog);
    void this.presence.leave([this.scrim.exit(parts.scrimExit, parts.animationSpec), this.panel.exit(exit, parts.animationSpec)], () => this.stopLeaving(dialog));
  }
  private raise(dialog: HTMLDialogElement): void {
    dialog.setAttribute("popover", "manual");
    const focused = document.activeElement as HTMLElement | null;
    dialog.showPopover();
    // Safari moves the focus into it like for a dialog that opens, although it is inert, or after Escape to nowhere at all.
    if (document.activeElement === focused) return;
    if (dialog.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
    if (!dialog.contains(focused)) focused?.focus({ preventScroll: true });
  }
  private stopLeaving(dialog: HTMLDialogElement): void {
    if (!dialog.hasAttribute("popover")) return;
    if (dialog.isConnected) dialog.hidePopover();
    dialog.removeAttribute("popover");
    dialog.inert = false;
  }
}
