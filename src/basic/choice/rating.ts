import { key, type Content } from "../../runtime/composer.ts";
import { remember, rememberUpdatedState } from "../../runtime/remember.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { Element, type WithModifier } from "../../foundation/element.ts";
import { BasicRadio, BasicRadioGroup } from "./radio.ts";

export interface RatingMark {
  /** 1 for the first one. */
  place: number;
  /** How much of it is filled, from 0 to 1. */
  fill: number;
}
export interface BasicRatingProps extends WithModifier {
  /** What is rated, e.g. "Food". */
  label: string;
  /** 0 when nobody has said anything yet. */
  value: number;
  /** Leave it out to only show a rating. */
  onValueChange?: (value: number) => void;
  max?: number;
  /** 0.5 for halves. 1 by default, and 0.5 for a rating that is only shown. */
  step?: number;
  /** What screen readers say, e.g. "3.5 of 5". */
  valueText?: (value: number, max: number) => string;
  /** Pressing the chosen one again, or Space on it, takes the rating back: `onValueChange` gets 0. */
  clearable?: boolean;
  /** What a press would choose now, for the mouse, and null when it is not over the rating. With ratingFill() it can be shown. */
  onHoverChange?: (value: number | null) => void;
  enabled?: boolean;
  required?: boolean;
  /** Forms send the number under this name. */
  name?: string;
  /** A <legend> that shows the label. Without it, only screen readers get to know it. */
  heading?: Content;
  /** For the box around the marks. A rating that is only shown has no other element, and takes `modifier`. */
  rowModifier?: ModifierChain;
  /** For the place of one mark that can be chosen. Leave no gaps, so the pointer is always on one of them. */
  itemModifier?: ModifierChain;
  /** For the native inputs, e.g. another focus ring. */
  inputModifier?: ModifierChain;
}

const DEFAULT_TEXT = (value: number, max: number): string => `${value} of ${max}`;
/** Sums of 0.1 are not exact. */
const rounded = (value: number): number => Math.round(value * 1000) / 1000;

/** How much of the mark at `place` a value fills, from 0 to 1: ratingFill(3.4, 4, 0.5) is 0.5. */
export const ratingFill = (value: number, place: number, step = 1): number =>
  rounded(Math.min(1, Math.max(0, Math.round(rounded(value / step)) * step - (place - 1))));

const OVER = Modifier.css({ position: "relative", display: "inline-grid" });

/**
 * A rating without a look: `content` draws one mark, such as a star. Giving one is a group of radio buttons, so the arrow keys work and
 * forms send it. Showing one is a picture with a name.
 */
export const BasicRating = (p: BasicRatingProps, content: (mark: RatingMark) => void): void => {
  const { value, onValueChange, max = 5, step = onValueChange ? 1 : 0.5, valueText = DEFAULT_TEXT, onHoverChange } = p;
  const latest = rememberUpdatedState(p);
  const hovered = remember(() => ({ value: null as number | null }));
  const places = Array.from({ length: max }, (_, i) => i + 1);
  const markAt = (place: number) => content({ place, fill: ratingFill(value, place, step) });

  if (!onValueChange) {
    Element("span", { modifier: Modifier.attrs({ role: "img", "aria-label": `${p.label}: ${valueText(value, max)}` }).then(p.modifier) }, () => {
      for (const place of places) key(place, () => markAt(place));
    });
    return;
  }

  const hover = (next: number | null) => {
    if (hovered.value === next) return;
    hovered.value = next;
    latest.value.onHoverChange?.(next);
  };
  // The browser moves the choice before it says "click", but `value` is still the old one: only a press on that one finds itself.
  const isChosen = (target: EventTarget | null) => target instanceof HTMLInputElement && target.type === "radio" && Number(target.value) === latest.value.value;
  const clearing = p.clearable && {
    // Taken back during the click, browsers would take it for a new choice.
    click: (e: MouseEvent) => { if (isChosen(e.target)) setTimeout(() => latest.value.onValueChange?.(0)); },
    // The Space key does nothing by itself on a radio button that is chosen.
    keydown: (e: KeyboardEvent) => {
      if (e.key !== " " || !isChosen(e.target)) return;
      e.preventDefault();
      latest.value.onValueChange?.(0);
    },
  };
  const Choice = (choice: number, modifier: ModifierChain | undefined, inside: Content) =>
    BasicRadio({ value: String(choice), contentDescription: valueText(choice, max), modifier, inputModifier: p.inputModifier }, inside);
  const parts = Math.max(1, Math.round(1 / step));

  BasicRadioGroup({
    label: p.heading ? undefined : p.label, value: value ? String(value) : "", onValueChange: (next) => onValueChange(Number(next)), name: p.name, required: p.required, enabled: p.enabled,
    modifier: p.modifier,
  }, () => {
    p.heading?.();
    Element("div", {
      modifier: p.rowModifier,
      on: {
        ...clearing,
        ...(onHoverChange && {
          pointermove: (e: PointerEvent) => {
            const input = (e.target as HTMLElement).closest("label")?.querySelector("input");
            if (e.pointerType === "mouse" && input && !input.matches(":disabled")) hover(Number(input.value));
          },
          pointerleave: () => hover(null),
        }),
      },
    }, () => {
      for (const place of places) {
        key(place, () => {
          if (parts === 1) return Choice(place, p.itemModifier, () => markAt(place));
          // One mark with a choice over every part of it.
          Element("span", { modifier: OVER.then(p.itemModifier) }, () => {
            markAt(place);
            for (let part = 1; part <= parts; part++) {
              key(part, () => Choice(rounded(place - 1 + part * step), Modifier.position("absolute").css({
                "inset-block": "0", "inset-inline-start": `${rounded(((part - 1) / parts) * 100)}%`, width: `${rounded(100 / parts)}%`, cursor: "inherit",
              }), () => {}));
            }
          });
        });
      }
    });
  });
};
