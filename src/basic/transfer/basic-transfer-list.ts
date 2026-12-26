import { key } from "../../runtime/composer.ts";
import { CompositionLocalProvider, compositionLocalOf } from "../../runtime/composition-local.ts";
import { remember } from "../../runtime/remember.ts";
import { mutableStateOf } from "../../runtime/state.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { focusGroup } from "../../style/modifier/focus.ts";
import { Element, type WithModifier } from "../../foundation/element.ts";
import { pressReset } from "../choice/press-reset.ts";
import { readerOf, type OptionId, type OptionReaders } from "../overlay/option-source.ts";
import { announce } from "../text/live-region.ts";
import { TypeAhead } from "../tree/tree-keys.ts";
import { otherSide, TransferModel, type TransferLabels, type TransferSide, type TransferState } from "./transfer-state.ts";

interface Scope {
  model: TransferModel<any, any>;
  labels: Required<TransferLabels>;
  check: (options: readonly any[], checked: boolean) => void;
  move: (from: TransferSide, all: boolean, near: HTMLElement) => void;
}
const LocalTransfer = compositionLocalOf<Scope>(() => {
  throw new Error("BasicTransferOptions and BasicTransferButton have to be inside a BasicTransferList.");
});

const ENGLISH = {
  move: (to: string, all: boolean) => `Move ${all ? "all" : "selected"} to ${to}`,
  moved: (count: number, to: string) => `${count} moved to ${to}`,
};

export interface BasicTransferListProps<T, Id extends OptionId> extends WithModifier, Pick<OptionReaders<T, Id>, "optionId" | "optionLabel" | "optionEnabled"> {
  /** Everything there is, in both lists together. */
  options: readonly T[];
  /** The ids of what is in the second list, in its order. */
  value: readonly Id[];
  onValueChange: (value: Id[]) => void;
  labels: TransferLabels;
  enabled?: boolean;
  /** Forms send every chosen id under this name. */
  name?: string;
}
/**
 * Two lists, to choose some things out of many: mark them in one list and move them to the other, without a look. The lists and the
 * buttons can be anywhere inside. `content` gets the numbers of both lists, for their headings.
 *
 *   BasicTransferList({ options: countries, value: trip.value, onValueChange: (ids) => (trip.value = ids), labels: { available: "All countries", chosen: "Trip" } }, () => {
 *     BasicTransferOptions({ side: "available" }, (country) => BasicText(country.label));
 *     BasicTransferButton({ to: "chosen" }, () => Icon(RIGHT));
 *     BasicTransferButton({ to: "available" }, () => Icon(LEFT));
 *     BasicTransferOptions({ side: "chosen" }, (country) => BasicText(country.label));
 *   });
 */
export const BasicTransferList = <T, Id extends OptionId = OptionId>(p: BasicTransferListProps<T, Id>, content: (state: TransferState) => void): void => {
  const checked = remember(() => mutableStateOf<ReadonlySet<Id>>(new Set()));
  const { value, enabled = true } = p;
  const labels = { ...ENGLISH, ...p.labels };
  const model = new TransferModel(p.options, value, checked.value, readerOf(p), enabled);

  const check = (options: readonly T[], isOn: boolean) => {
    const next = new Set(checked.value);
    for (const option of options) if (isOn) next.add(model.reader.optionId(option)); else next.delete(model.reader.optionId(option));
    checked.value = next;
  };
  const move = (from: TransferSide, all: boolean, near: HTMLElement) => {
    const options = model.movable(from, all);
    if (!options.length) return;
    check(options, false);
    p.onValueChange(model.after(from, options));
    announce(near, labels.moved(options.length, labels[otherSide(from)]), "polite");
  };

  Element("div", { modifier: p.modifier }, () => {
    CompositionLocalProvider([LocalTransfer.provides({ model, labels, check, move })], () => content({
      available: model.column("available", labels.available, check), chosen: model.column("chosen", labels.chosen, check),
    }));
    if (p.name && enabled) for (const id of value) key(id, () => Element("input", { attrs: { type: "hidden", name: p.name, value: String(id) } }));
  });
};

export interface TransferOptionState {
  isChecked: boolean;
  isEnabled: boolean;
}
export interface BasicTransferOptionsProps extends WithModifier {
  side: TransferSide;
  /** For every option. States are there as modifiers too: `selected()` while it is marked, and `disabled()`. */
  optionModifier?: ModifierChain;
}

const optionsIn = (list: HTMLElement): HTMLElement[] => [...list.querySelectorAll<HTMLElement>("[role=option]")];

/**
 * One of the two lists. It is one stop for Tab. The arrow keys and first letters move, Space and a press mark an option, Shift goes on marking
 * from the last one, and Ctrl+A marks all of them.
 */
export const BasicTransferOptions = <T>(p: BasicTransferOptionsProps, content: (option: T, state: TransferOptionState) => void): void => {
  const { model, labels, check } = LocalTransfer.current;
  const options = model.lists[p.side] as T[];
  const usable = (list: readonly T[]) => list.filter((option) => model.canCheck(option));
  const memory = remember(() => ({ typeAhead: new TypeAhead(), last: null as OptionId | null }));

  const mark = (at: number, extend: boolean) => {
    const from = extend ? options.findIndex((option) => model.reader.optionId(option) === memory.last) : -1;
    memory.last = model.reader.optionId(options[at]);
    if (from >= 0) check(usable(options.slice(Math.min(from, at), Math.max(from, at) + 1)), true);
    else check(usable([options[at]]), !model.isChecked(options[at]));
  };
  const onClick = (e: MouseEvent) => {
    const at = optionsIn(e.currentTarget as HTMLElement).indexOf((e.target as HTMLElement).closest<HTMLElement>("[role=option]")!);
    if (at >= 0) mark(at, e.shiftKey);
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const elements = optionsIn(e.currentTarget as HTMLElement);
    const at = elements.indexOf(e.target as HTMLElement);
    if (e.defaultPrevented || at < 0 || e.altKey) return;
    if (e.ctrlKey || e.metaKey) {
      if (e.key.toLowerCase() !== "a") return;
      const all = usable(options);
      check(all, all.some((option) => !model.isChecked(option)));
    } else if (e.key === " " && !memory.typeAhead.isActive) mark(at, e.shiftKey);
    else if (e.shiftKey && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      const to = Math.min(options.length - 1, Math.max(0, at + (e.key === "ArrowDown" ? 1 : -1)));
      memory.last ??= model.reader.optionId(options[at]);
      elements[to].focus();
      mark(to, true);
    } else if ([...e.key].length === 1) elements[memory.typeAhead.find(e.key, options.map(model.reader.optionLabel), at)]?.focus();
    else return;
    e.preventDefault();
  };

  Element("ul", {
    modifier: Modifier.semantics({ role: "listbox", label: labels[p.side] }).attr("aria-multiselectable", "true").then(focusGroup({ orientation: "vertical", wrap: false })).then(p.modifier),
    on: { click: onClick, keydown: onKeyDown },
  }, () => {
    for (const option of options) {
      key(model.reader.optionId(option), () => {
        const [isChecked, isEnabled] = [model.isChecked(option), model.canCheck(option)];
        Element("li", {
          modifier: p.optionModifier, attrs: { role: "option", tabindex: 0, "aria-selected": String(isChecked), "aria-disabled": isEnabled ? null : "true" },
        }, () => content(option, { isChecked, isEnabled }));
      });
    }
  });
};

export interface BasicTransferButtonProps extends WithModifier {
  /** The list that it moves things to. */
  to: TransferSide;
  /** Everything, instead of only what is marked. */
  all?: boolean;
}
/** Moves what is marked, or everything, to the other list. Its name comes from the `labels` of the list. */
export const BasicTransferButton = (p: BasicTransferButtonProps, content: (state: { isEnabled: boolean }) => void): void => {
  const { model, labels, move } = LocalTransfer.current;
  const { to, all = false } = p;
  const isEnabled = model.movable(otherSide(to), all).length > 0;
  Element("button", {
    modifier: pressReset().then(p.modifier),
    // Not `disabled`: nothing is marked any more after a move, and the button would lose the focus.
    attrs: { type: "button", "aria-label": labels.move(labels[to], all), "aria-disabled": isEnabled ? null : "true" },
    on: {
      click: (e) => {
        // Safari leaves the focus on the option, which is about to go.
        e.currentTarget.focus({ preventScroll: true });
        move(otherSide(to), all, e.currentTarget);
      },
    },
  }, () => content({ isEnabled }));
};
