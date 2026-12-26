import { Element } from "../../foundation/element.ts";
import { key } from "../../runtime/composer.ts";
import { DisposableEffect } from "../../runtime/effects.ts";
import { remember, rememberElementRef, rememberUpdatedState } from "../../runtime/remember.ts";
import { mutableStateOf } from "../../runtime/state.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { moveInRows } from "./calendar-math.ts";

export interface Choice {
  value: number;
  text: string;
  enabled: boolean;
}
export interface ChoiceListProps {
  label: string;
  choices: Choice[];
  /** The one that has the focus first, and that is scrolled to. */
  selected: number | null;
  /** The year or month it is now. */
  current: number | null;
  columns: number;
  autofocus?: boolean;
  onPick: (value: number) => void;
  /** For every choice. */
  modifier?: ModifierChain;
}

/** Years or months in rows. One Tab stop; the arrow keys go through it in both directions. */
export const ChoiceList = (p: ChoiceListProps): void => {
  const { choices, columns } = p;
  const list = rememberElementRef();
  const latest = rememberUpdatedState(p);
  const focused = remember(() => mutableStateOf<number | null>(null));
  const stop = [focused.value, p.selected, p.current].find((v) => v !== null && choices.some((c) => c.value === v)) ?? choices[0]?.value;

  const optionOf = (e: Event) => (e.target as globalThis.Element).closest<HTMLElement>("[role=option]");
  const events = remember(() => ({
    click: (e: Event) => {
      const option = optionOf(e);
      if (option && option.getAttribute("aria-disabled") !== "true") latest.value.onPick(Number(option.dataset.value));
    },
    keydown: (e: KeyboardEvent) => {
      const option = optionOf(e);
      if (!option || e.ctrlKey || e.altKey || e.metaKey) return;
      const { choices: all, columns: perRow } = latest.value;
      const at = all.findIndex((c) => c.value === Number(option.dataset.value));
      const to = moveInRows(at, e.key, { count: all.length, columns: perRow, rtl: getComputedStyle(option).direction === "rtl" });
      if (to === null) return;
      e.preventDefault();
      focused.value = all[to].value;
      list.current?.querySelector<HTMLElement>(`[data-value="${all[to].value}"]`)?.focus();
    },
  }));

  Element("div", {
    ref: list, on: events,
    modifier: Modifier.fillMaxSize().position("relative").css({
      display: "grid", "grid-template-columns": `repeat(${columns}, minmax(0, 1fr))`, "align-content": columns === 1 || choices.length > 12 ? "start" : "space-evenly",
      "overflow-y": "auto", "overscroll-behavior": "contain",
    }),
    attrs: { role: "listbox", "aria-label": p.label, "data-k-choices": "" },
  }, () => {
    for (const { value, text, enabled } of choices) {
      key(value, () => Element("button", {
        modifier: p.modifier,
        attrs: {
          type: "button", role: "option", "data-value": value, tabindex: value === stop ? 0 : -1, "aria-selected": String(value === p.selected),
          "aria-current": value === p.current ? "date" : null, "aria-disabled": enabled ? null : "true", autofocus: p.autofocus && value === stop,
        },
        text,
      }));
    }
  });
  DisposableEffect(list, () => {
    const box = list.current!;
    const show = () => {
      const option = box.querySelector<HTMLElement>("[tabindex='0']");
      // Not scrollIntoView(), which would move the page as well.
      if (option) box.scrollTop = option.offsetTop - (box.clientHeight - option.offsetHeight) / 2;
    };
    show();
    // A popup is only shown after what is in it was made, and until then nothing has a place.
    if (box.clientHeight || !globalThis.ResizeObserver) return;
    const observer = new ResizeObserver(() => {
      if (!box.clientHeight) return;
      observer.disconnect();
      show();
    });
    observer.observe(box);
    return () => observer.disconnect();
  });
};
