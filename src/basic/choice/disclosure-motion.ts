import { canMove, specFor, type ElementAnimationSpec } from "../../animation/element-spec.ts";
import { EXPAND, SHRINK } from "../../animation/expandable-content.ts";
import { PresenceAnimator } from "../../animation/presence-animator.ts";
import { flushSync } from "../../runtime/composer.ts";

/** What the controller needs from the composable. */
export interface DisclosureOptions {
  isExpanded: boolean;
  /** Tells the app. Its answer is the next `isExpanded`. */
  onChange: (expanded: boolean) => void;
  animationSpec: ElementAnimationSpec | null | undefined;
}

/**
 * Someone pressed a header, and the browser is about to open or close something. Everything else that opens by itself, such as a
 * part with a word that was searched for, has to be there at once, because the browser scrolls to it. The same goes for the others
 * in its group.
 */
let isPressed = false;
let pressEnds: ReturnType<typeof setTimeout> | undefined;
/** Safari opens it a moment after a click with the mouse, when a timeout of 0 has passed already. */
const PRESS_LASTS = 50;
const notePress = (): void => {
  isPressed = true;
  clearTimeout(pressEnds);
  pressEnds = setTimeout(() => { isPressed = false; }, PRESS_LASTS);
};

const onPage = new Set<DisclosureMotion>();

/**
 * Opens and closes a <details> smoothly. The browser stays in charge of when: a press, the keys, others with the same name, and a
 * search on the page all change `open`, and this only sees that it changed. That happens before anything is drawn, so a part that
 * closes can be opened again until its content has shrunk. Meanwhile it has no `name`, or it would close the one that was opened.
 */
export class DisclosureMotion {
  private readonly animator = new PresenceAnimator("disclosure");
  private details: HTMLDetailsElement | null = null;
  private observer: MutationObserver | null = null;
  /** What people should see, also while `open` is only there for the animation. */
  private isOpen = false;
  private closing: { name: string | null } | null = null;
  private isChanging = false;

  constructor(private readonly read: () => DisclosureOptions) {}

  readonly attach = (element: HTMLElement): (() => void) => {
    const details = (this.details = element as HTMLDetailsElement);
    const controller = new AbortController();
    // Before others see it, because the header can stop the event on its way up.
    details.firstElementChild!.addEventListener("click", notePress, { capture: true, signal: controller.signal });
    // Also for browsers that open it without a change that can be observed in time.
    details.addEventListener("toggle", this.follow, { signal: controller.signal });
    this.observer = new MutationObserver(this.follow);
    this.observer.observe(details, { attributes: true, attributeFilter: ["open"] });
    onPage.add(this);
    // Someone may have opened it before the page came to life.
    this.isOpen = this.read().isExpanded;
    this.follow();
    return () => {
      onPage.delete(this);
      controller.abort();
      this.observer?.disconnect();
      this.finish();
      this.details = this.observer = null;
    };
  };

  private get body(): HTMLElement { return this.details!.lastElementChild as HTMLElement; }

  private readonly follow = (): void => {
    const { details, closing } = this;
    if (!details || this.isChanging) return;
    const { isExpanded, onChange } = this.read();
    // While it closes, `open` is there. Without it, someone pressed again. The app can want it back as well.
    const next = closing ? !details.open || isExpanded : details.open;
    if (next === this.isOpen) return;
    const wasPressed = isPressed;
    if (isExpanded !== next) {
      onChange(next);
      flushSync();
      if (!this.details) return;
    }
    // Those that the browser closed for this one are opened again first. If anything were measured before that, the page would be too
    // short for where it is scrolled to, and jump.
    this.isOpen = next;
    if (wasPressed && next) for (const other of onPage) other.follow();
    // The app may keep it as it was. When it has the new value already, the change came from there.
    const answer = this.read().isExpanded;
    this.show(answer, answer === next && (wasPressed || isExpanded === next));
  };

  private show(open: boolean, isOurs: boolean): void {
    const details = this.details!;
    const { body } = this;
    const { animationSpec } = this.read();
    const moves = isOurs && canMove(animationSpec);
    this.isOpen = open;
    this.change(() => {
      this.endClosing();
      details.open = open;
      if (!moves) return this.animator.stop();
      if (open) return this.animator.enter(body, EXPAND, specFor(body, animationSpec));
      const closing = (this.closing = { name: details.getAttribute("name") });
      details.removeAttribute("name");
      details.setAttribute("data-k-closing", "");
      details.open = true;
      body.inert = true;
      // Behind a closed tab, nobody would see it.
      if (!details.getClientRects().length) return this.finish();
      void this.animator.exit(body, SHRINK, specFor(body, animationSpec)).then(() => { if (this.closing === closing) this.change(() => this.finish()); });
    });
  }
  /** Its content has shrunk. */
  private finish(): void {
    this.endClosing();
    this.animator.stop();
  }
  private endClosing(): void {
    const [details, { closing, body }] = [this.details!, this];
    if (!closing) return;
    this.closing = null;
    details.removeAttribute("data-k-closing");
    body.inert = false;
    // Before it has its name again, or the browser would close it for the sake of the others in its group, or those for this one.
    details.open = false;
    if (closing.name !== null) details.setAttribute("name", closing.name);
  }
  /** What happens to `open` in here is no news. */
  private change(work: () => void): void {
    this.isChanging = true;
    work();
    this.observer?.takeRecords();
    this.isChanging = false;
  }
}
