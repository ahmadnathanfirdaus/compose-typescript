import {
  Animatable, expandVertically, fadeIn, fadeOut, shrinkVertically, spring, Spring, tween, flushSync, key, remember, rememberUpdatedState,
  derivedStateOf, mutableStateOf, widgetCss, Modifier, draggable, Element, type Content, type WithModifier,
} from "../../framework.ts";
import { PresenceAnimator } from "../../building-blocks/index.ts";
import { Colors, Elevation } from "../theme/theme.ts";
import { Button } from "../button/button.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { Text } from "../text/text.ts";
import { directionOf, limitSwipe, releaseSwipe, type SwipeDirection } from "./swipe-rules.ts";
import { tick } from "./tick.ts";

export interface SwipeAction {
  /** What swiping does, e.g. "Delete the chat with Sari". Also the text of the button for the keyboard. */
  label: string;
  /** Shown below the item while it moves this way: a color with an icon. It fills the whole item. */
  background: (state: SwipeToDismissState) => void;
  /** Asked first. The item goes back on false; while a promise is open it waits out of sight. */
  confirm?: () => boolean | Promise<boolean>;
  /** Take the item out of the list here. Runs after it has collapsed. Offer a way to undo it, such as a snackbar. */
  onDismiss: () => void;
  /** false for actions that keep the item, such as marking it as read. It then goes back to its place. */
  removes?: boolean;
}

/** For the item that moves. `actions` is the box with the buttons for the keyboard. */
export interface SwipeToDismissLook extends Look<"container", "item" | "actions"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { swipeToDismissBox: SwipeToDismissLook }
}

export interface SwipeToDismissBoxProps extends WithModifier, SwipeToDismissLook {
  /** From the start of the line: to the right, and to the left in a language that is written from right to left. */
  startToEnd?: SwipeAction;
  endToStart?: SwipeAction;
  state?: SwipeToDismissState;
  enabled?: boolean;
  /** Part of the width that is far enough. Defaults to 0.4. */
  positionalThreshold?: number;
  /** A faster throw is enough by itself, in px per second. Defaults to 700. */
  velocityThreshold?: number;
  /**
   * Replaces the buttons for the keyboard and screen readers, e.g. with a menu. Everything a swipe does has to be in
   * there: call `state.dismiss(direction)`. null leaves them out, for items that already have their own.
   */
  actions?: ((state: SwipeToDismissState) => void) | null;
}

type Latest = Omit<SwipeToDismissBoxProps, "modifier" | "state">;
type Phase = "resting" | "leaving" | "gone";

const RETURN = spring({ stiffness: Spring.StiffnessMediumLow, visibilityThreshold: 0.5 });
const LEAVE = tween(180);
const COLLAPSE = tween(200);

/** Lets the app follow a SwipeToDismissBox, dismiss it from a menu, or bring it back. */
export class SwipeToDismissState {
  private readonly position = new Animatable(0);
  private readonly phase = mutableStateOf<Phase>("resting");
  private readonly side = derivedStateOf(() => directionOf(this.position.value));
  private readonly far = mutableStateOf(false);
  private readonly collapse = new PresenceAnimator("dismiss");
  private element: HTMLElement | null = null;
  private read: () => Latest = () => ({});
  /** -1 when the line goes from right to left. */
  private sign = 1;
  private attempt = 0;

  /** px from its place; positive toward the end of the line. Read it in graphicsLayer(() => ...). */
  get offset(): number { return this.position.value; }
  /** Where it is moving to, or null at rest. */
  get direction(): SwipeDirection | null { return this.side.value; }
  /** Letting go now would dismiss it. */
  get isPastThreshold(): boolean { return this.far.value; }
  get isDismissed(): boolean { return this.phase.value === "gone"; }

  /** The same as swiping all the way. Resolves to false when it was refused. */
  readonly dismiss = async (direction: SwipeDirection): Promise<boolean> => {
    const action = this.read()[direction];
    const { element } = this;
    if (!action || !element || this.phase.value !== "resting") return false;
    const attempt = ++this.attempt;
    this.onDragStarted();
    this.phase.value = "leaving";
    const answer = action.confirm?.() ?? true;
    if (answer === false) return this.goBack();
    const away = (direction === "startToEnd" ? 1 : -1) * element.offsetWidth;
    if (action.removes === false && answer === true) {
      action.onDismiss();
      return this.goBack(true);
    }
    const [isAllowed] = await Promise.all([
      Promise.resolve(answer).catch(() => false), this.position.animateTo(away, { animationSpec: LEAVE }),
    ]);
    if (attempt !== this.attempt) return false;
    if (!isAllowed) return this.goBack();
    if (action.removes === false) {
      action.onDismiss();
      return this.goBack(true);
    }
    await this.collapse.exit(element, shrinkVertically().plus(fadeOut()), COLLAPSE);
    if (attempt !== this.attempt) return false;
    this.phase.value = "gone";
    const next = nextFocus(element);
    action.onDismiss();
    flushSync();
    next?.();
    return true;
  };

  /** Brings back an item that was dismissed but is still in the list, for example because the server refused. */
  readonly reset = (): void => {
    this.attempt++;
    const { element } = this;
    const wasGone = this.phase.value === "gone";
    this.phase.value = "resting";
    this.far.value = false;
    this.position.snapTo(0);
    if (element && wasGone) this.collapse.enter(element, expandVertically().plus(fadeIn()), COLLAPSE);
  };

  private goBack(result = false): boolean {
    this.phase.value = "resting";
    this.far.value = false;
    void this.position.animateTo(0, { animationSpec: RETURN });
    return result;
  }

  // Internal, for SwipeToDismissBox

  attach(element: HTMLElement, read: () => Latest): () => void {
    this.element = element;
    this.read = read;
    return () => {
      this.attempt++;
      this.position.stop();
      if (this.element === element) this.element = null;
    };
  }
  private get allowed(): Record<SwipeDirection, boolean> {
    const { startToEnd, endToStart } = this.read();
    return { startToEnd: Boolean(startToEnd), endToStart: Boolean(endToStart) };
  }
  readonly onDragStarted = (): void => {
    this.sign = this.element && getComputedStyle(this.element).direction === "rtl" ? -1 : 1;
  };
  readonly layer = () => ({ translationX: this.position.value * this.sign });
  private outcome(velocity: number): SwipeDirection | null {
    const { positionalThreshold = 0.4, velocityThreshold = 700 } = this.read();
    return releaseSwipe({ offset: this.offset, velocity, width: this.element?.offsetWidth ?? 0, positionalThreshold, velocityThreshold, allowed: this.allowed });
  }
  readonly onDelta = (delta: number): void => {
    if (this.phase.value !== "resting" || !this.element) return;
    this.position.snapTo(limitSwipe(this.offset, delta * this.sign, this.element.offsetWidth, this.allowed));
    const isFar = this.outcome(0) !== null;
    if (isFar && !this.far.value) tick();
    this.far.value = isFar;
  };
  readonly onDragStopped = (velocity: number): void => {
    if (this.phase.value !== "resting") return;
    const direction = this.outcome(velocity * this.sign);
    if (direction) void this.dismiss(direction);
    else this.goBack();
  };
}

export const rememberSwipeToDismissState = (): SwipeToDismissState => remember(() => new SwipeToDismissState());

const BOX = "data-k-swipe";
/** When the item that has the focus goes away, the next one gets it instead of the start of the page. */
const nextFocus = (element: HTMLElement): (() => void) | undefined => {
  const focused = document.activeElement;
  if (!element.contains(focused)) return;
  const boxes = [...document.querySelectorAll<HTMLElement>(`[${BOX}]`)];
  const at = boxes.indexOf(element);
  const place = [...element.querySelectorAll("button")].indexOf(focused as HTMLButtonElement);
  return () => {
    const next = [...boxes.slice(at + 1), ...boxes.slice(0, at).reverse()].find((box) => box.isConnected);
    const buttons = next?.querySelectorAll("button");
    (buttons?.[place] ?? buttons?.[0])?.focus();
  };
};

const useSwipeCss = widgetCss("swipe", [
  `[data-k-swipe-actions]{position:absolute;inset-block:0;inset-inline-end:0;z-index:1;display:flex;align-items:center;gap:8px;padding-inline:8px}`,
  // Not display: none, which would also hide them from the keyboard and from screen readers.
  `[data-k-swipe-actions]:not(:focus-within){opacity:0;pointer-events:none;clip-path:inset(50%)}`,
]);
const fill = Modifier.position("absolute", { top: 0, right: 0, bottom: 0, left: 0 });

/**
 * An item that is swiped away to the side. Give the content a background that is not see-through. Scrolling up and down
 * still works from the item, and going back halfway is always possible.
 *
 *   key(chat.id, () => SwipeToDismissBox({
 *     endToStart: { label: stringResource("delete"), background: () => DeleteBackground(), onDismiss: () => vm.delete(chat) },
 *   }, () => ChatRow(chat)));
 */
export const SwipeToDismissBox = (props: SwipeToDismissBoxProps, content: Content): void => {
  const p = { ...props, ...lookFor("swipeToDismissBox", props) };
  useSwipeCss();
  const own = rememberSwipeToDismissState();
  const { state = own, startToEnd, endToStart, enabled = true, actions } = p;
  const latest = rememberUpdatedState<Latest>(p);
  const swipe = enabled && (startToEnd || endToStart)
    // The buttons below do the same from the keyboard.
    ? draggable({ orientation: "horizontal", keyboardStep: false, onDragStarted: state.onDragStarted, onDelta: state.onDelta, onDragStopped: state.onDragStopped }) : undefined;

  const { direction } = state;

  Element("div", {
    // Only while it moves, or the outline of what has the focus would be cut off.
    modifier: Modifier.fillMaxWidth().position("relative").css({ overflow: direction ? "clip" : "visible" }).overrideWith(p.modifier)
      .attach({ name: "swipe-to-dismiss", key: state, value: latest, setup: (element, read) => state.attach(element, () => read().value) }),
    attrs: { [BOX]: "" },
  }, () => {
    const shown = direction && p[direction];
    if (shown) key(direction, () => Element("div", { modifier: fill.css({ display: "grid" }), attrs: { "aria-hidden": "true" } }, () => shown.background(state)));
    Element("div", {
      // It lies above what comes out from below it.
      modifier: Modifier.position("relative").background(p.colors?.container ?? Colors.surface).shadow(direction ? Elevation.level3 : "none")
        .overrideWith(lookModifier(p)).overrideWith(p.parts?.item).then(swipe).graphicsLayer(state.layer),
      attrs: { inert: state.isDismissed },
    }, content);
    if (enabled && actions !== null) {
      Element("div", { modifier: p.parts?.actions, attrs: { "data-k-swipe-actions": "" } }, () => {
        if (actions) return actions(state);
        for (const side of ["startToEnd", "endToStart"] as const) {
          const action = p[side];
          if (action) key(side, () => Button({ variant: "tonal", size: "small", onClick: () => void state.dismiss(side) }, () => Text(action.label)));
        }
      });
    }
  });
};
