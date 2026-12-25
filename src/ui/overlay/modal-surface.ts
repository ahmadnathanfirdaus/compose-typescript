import { fadeIn, fadeOut, type EnterTransition, type ExitTransition } from "../../animation/enter-exit.ts";
import type { ElementRef } from "../../host/types.ts";
import { flushSync, type Content } from "../../runtime/composer.ts";
import { DisposableEffect } from "../../runtime/effects.ts";
import { remember, rememberUpdatedState } from "../../runtime/remember.ts";
import type { State } from "../../runtime/state.ts";
import { widgetCss } from "../../style/css-registry.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { Colors } from "../../style/theme.ts";
import { Element, type WithModifier } from "../element.ts";
import { addBackEntry } from "./back-entry.ts";
import { pushLayer } from "./layers.ts";
import { openerOf } from "./menu-keys.ts";
import { lockPageScroll } from "./page-scroll.ts";
import { AnimatedPart, Presence, rememberWhileOpen, type Speed } from "./presence.ts";

/** What every overlay that blocks the page has in common. */
export interface ModalProps extends WithModifier {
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

/** How one kind of modal looks and behaves. Not public. */
export interface ModalLook {
  aria: Record<string, string | null | undefined>;
  /** Fills the screen and puts the panel in its place. */
  frame: ModifierChain;
  /** The part that moves. */
  panel: ModifierChain;
  /** Inside the panel; the modifier of the caller is added here. */
  surface: ModifierChain;
  scrim?: ModifierChain;
  speed: Speed;
  enter: (panel: HTMLElement) => EnterTransition;
  exit: (panel: HTMLElement) => ExitTransition;
  /** Gets the focus when nothing inside asks for it with autofocus. The browser picks the first control otherwise. */
  initialFocus?: () => HTMLElement | null | undefined;
  /** false ignores Escape, clicks outside, and the back button, e.g. while something is being saved. */
  dismissible?: boolean;
  /** Return true when the key was handled. */
  onKeyEvent?: (event: KeyboardEvent) => boolean | void;
  /** Runs once it is on the page, before the first frame. */
  onShown?: (panel: HTMLElement) => (() => void) | void;
}

const useModalCss = widgetCss("modal", ["dialog[data-k-modal]::backdrop{background:none}"]);

const layer = Modifier.position("absolute", { top: 0, right: 0, bottom: 0, left: 0 });
const place = Modifier.position("fixed", { top: 0, right: 0, bottom: 0, left: 0 }).size("100%").margin(0).css({ overflow: "hidden" });
// Dragging the shade must not scroll the page, but zooming in stays possible everywhere.
const shade = layer.background(Colors.scrim).css({ "touch-action": "pinch-zoom" });
// Lets the pointer through to the shade. The on-screen keyboard of phones covers the page without making it smaller.
const area = layer.css({ display: "grid", "pointer-events": "none", "padding-bottom": "var(--k-keyboard,0px)" });
const reachable = Modifier.css({ "pointer-events": "auto", "overscroll-behavior": "contain" });

/** Measures how much of the screen the on-screen keyboard covers. */
const followKeyboard = (dialog: HTMLElement): (() => void) => {
  const viewport = window.visualViewport;
  if (!viewport) return () => {};
  const update = () => {
    // Zooming in makes the visible part smaller as well.
    const covered = viewport.scale > 1.01 ? 0 : Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop);
    dialog.style.setProperty("--k-keyboard", `${Math.round(covered)}px`);
  };
  viewport.addEventListener("resize", update);
  viewport.addEventListener("scroll", update);
  update();
  return () => {
    viewport.removeEventListener("resize", update);
    viewport.removeEventListener("scroll", update);
  };
};

/**
 * Runs the native <dialog>: the browser keeps the focus inside, makes the page behind it inert, and gives the focus
 * back to the opener.
 */
class ModalController {
  readonly dialog: ElementRef<HTMLDialogElement> = { current: null };
  readonly presence = new Presence();
  readonly scrim = new AnimatedPart();
  readonly panel = new AnimatedPart();
  private showing = false;
  /** The pointer went down inside, so a click that ends outside is the end of selecting text. */
  private pressedInside = false;

  constructor(private readonly latest: State<ModalProps & { look: ModalLook }>) {}

  show(): () => void {
    const dialog = this.dialog.current!;
    const { look, closeOnBack } = this.latest.value;
    this.showing = true;
    this.presence.stay();
    this.stopLeaving(dialog);

    // Chosen from a menu, which is about to go. The focus has to come back to the button of that menu instead.
    const menu = document.activeElement?.closest("[role=menu]");
    if (menu && !menu.contains(dialog)) openerOf(menu)?.focus({ preventScroll: true });
    const unlockScroll = lockPageScroll();
    dialog.showModal();
    const panel = this.panel.ref.current!;
    const stop = [pushLayer(dialog), followKeyboard(dialog), look.onShown?.(panel)];
    (dialog.querySelector<HTMLElement>("[autofocus]") ?? look.initialFocus?.())?.focus();
    this.scrim.enter(fadeIn(), look.speed);
    this.panel.enter(look.enter(panel), look.speed);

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
      unlockScroll();
      dialog.close();
      this.leave(dialog);
    };
  }

  dismiss(): void {
    const { look, onDismissRequest } = this.latest.value;
    if (look.dismissible !== false) onDismissRequest();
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
      if (!e.defaultPrevented && this.latest.value.look.onKeyEvent?.(e)) e.preventDefault();
    },
    pointerdown: (e: PointerEvent) => {
      this.pressedInside = this.isInside(e.target);
    },
    click: (e: MouseEvent) => {
      const { pressedInside } = this;
      this.pressedInside = false;
      // What was clicked may have made room for something else already, such as a year for its months.
      const isGone = !(e.target as Node).isConnected;
      if (pressedInside || isGone || this.isInside(e.target) || this.latest.value.dismissOnClickOutside === false) return;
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
    if (typeof dialog.showPopover !== "function" || !dialog.isConnected) return this.presence.remove();
    const { look } = this.latest.value;
    dialog.inert = true;
    dialog.setAttribute("popover", "manual");
    const focused = document.activeElement as HTMLElement | null;
    dialog.showPopover();
    // Safari moves the focus into it like for a dialog that opens, although it is inert.
    if (dialog.contains(document.activeElement)) {
      (document.activeElement as HTMLElement).blur();
      if (!dialog.contains(focused)) focused?.focus({ preventScroll: true });
    }
    void this.presence.leave(
      [this.scrim.exit(fadeOut(), look.speed), this.panel.exit(look.exit(this.panel.ref.current!), look.speed)],
      () => this.stopLeaving(dialog),
    );
  }
  private stopLeaving(dialog: HTMLDialogElement): void {
    if (!dialog.hasAttribute("popover")) return;
    if (dialog.isConnected) dialog.hidePopover();
    dialog.removeAttribute("popover");
    dialog.inert = false;
  }
}

export const ModalSurface = (p: ModalProps, look: ModalLook, content: Content): void => {
  useModalCss();
  const latest = rememberUpdatedState({ ...p, look });
  const modal = remember(() => new ModalController(latest));
  const shown = rememberWhileOpen(p.open, { look, content, modifier: p.modifier });
  const present = modal.presence.isPresent(p.open);

  Element("dialog", { ref: modal.dialog, modifier: place, attrs: { ...shown.look.aria, "data-k-modal": "" }, on: modal.events }, () => {
    if (!present) return;
    Element("div", { ref: modal.scrim.ref, modifier: shade.then(shown.look.scrim) });
    Element("div", { modifier: area.then(shown.look.frame) }, () => {
      Element("div", { ref: modal.panel.ref, modifier: reachable.then(shown.look.panel) }, () => {
        Element("div", { modifier: shown.look.surface.then(shown.modifier) }, shown.content);
      });
    });
  });
  DisposableEffect(p.open, () => (p.open ? modal.show() : undefined));
};
