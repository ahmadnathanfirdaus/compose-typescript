import type { ElementRef } from "../../host/types.ts";
import type { LazyLayout } from "../../lazy/lazy-layout.ts";
import { flushSync } from "../../runtime/composer.ts";
import { remember, rememberId } from "../../runtime/remember.ts";
import { mutableStateOf } from "../../runtime/state.ts";
import { screenFrom } from "../../style/breakpoints.ts";
import { announce } from "../text/live-region.ts";
import { isSameList, listOptions, OptionSearch, type OptionList } from "./option-list.ts";
import { readerOf, type OptionId, type OptionReaders, type OptionSource, type Reader } from "./option-source.ts";
import { selectLabels, type SelectLabels } from "./select-labels.ts";

/** What a field with a list to search in does, for one choice or several, whatever it looks like. */
export interface PickerBehavior<T, Id extends OptionId> extends OptionReaders<T, Id>, OptionSource<T> {
  /** Names the field, and the panel with the list. */
  label: string;
  /** The label of a chosen id whose option is not in `options`, e.g. because it comes from a server. */
  labelFor?: (id: Id) => string | undefined;
  /** Adds a way to choose nothing. */
  clearable?: boolean;
  enabled?: boolean;
  /** Shows the choice, but nobody can change it. */
  readOnly?: boolean;
  /** "auto" is a sheet over the whole screen on phones, and a popup next to the field everywhere else. */
  opensAs?: "auto" | "popup" | "sheet";
  labels?: Partial<SelectLabels>;
}
export interface PickerChoice<T, Id> {
  multiple: boolean;
  chosen: readonly Id[];
  onChosen: (ids: Id[], options: T[]) => void;
  max?: number;
}

export interface ChosenOption<T, Id> {
  id: Id;
  label: string;
  /** Unknown until it was in `options` once. */
  option: T | undefined;
  remove: () => void;
}

type Shape = "popup" | "sheet";
const PAGE = 10;

/** What outlives one run of the composable. */
class PickerMemory<T, Id extends OptionId> {
  readonly shape = mutableStateOf<Shape | null>(null);
  readonly query = mutableStateOf("");
  /** Highlighted with the arrow keys. null is the one that Enter would choose without them. */
  readonly active = mutableStateOf<Id | null>(null);
  readonly trigger: ElementRef = { current: null };
  /** What the popup lies next to, when there is a box around the trigger. */
  readonly box: ElementRef = { current: null };
  readonly input: ElementRef<HTMLInputElement> = { current: null };
  layout: LazyLayout | null = null;
  options: readonly T[] = [];
  /** Chosen options stay known when a server sends others. */
  readonly known = new Map<Id, T>();
  isLoadingMore = false;

  /** A copy, because a state list keeps its identity when it changes, and the same one while nothing did. */
  keep(options: readonly T[]): readonly T[] {
    if (!isSameList(this.options, options)) this.options = [...options];
    return this.options;
  }
}

export interface Picker<T, Id extends OptionId> {
  read: Reader<T, Id>;
  labels: SelectLabels;
  memory: PickerMemory<T, Id>;
  panelId: string;
  listId: string;
  shape: Shape | null;
  isOpen: boolean;
  query: string;
  /** What fits what was typed. Empty while closed. */
  list: OptionList<T, Id>;
  activeId: Id | null;
  chosen: ChosenOption<T, Id>[];
  isMultiple: boolean;
  /** As many as allowed are chosen. */
  isFull: boolean;
  max: number | undefined;
  optionDomId: (id: Id) => string;
  isChosen: (id: Id) => boolean;
  isEnabled: (option: T, id: Id) => boolean;
  /** What is read aloud, and shown while there are no options. */
  status: { kind: "loading" | "failed" | "empty" | "ready"; text: string };
  hasMore: boolean;
  open: (query?: string) => void;
  close: () => void;
  /** From the last render on: closes one that is open. */
  toggle: () => void;
  type: (query: string) => void;
  choose: (option: T) => void;
  /** Everything in the list that can be chosen, up to the limit. */
  chooseShown: () => void;
  /** How many that would add. */
  addable: number;
  clear: () => void;
  removeLast: () => void;
  loadMore: (() => void) | undefined;
  retry: (() => void) | undefined;
  onTriggerKey: (e: KeyboardEvent) => void;
  onSearchKey: (e: KeyboardEvent) => void;
}

const NOTHING: OptionList<any, any> = { rows: [], options: [], ids: [], rowOf: new Map() };
const isPhone = (): boolean => typeof matchMedia === "function" && !matchMedia(screenFrom("sm")).matches;
const isLetter = (e: KeyboardEvent): boolean => e.key.length === 1 && e.key !== " " && !e.ctrlKey && !e.metaKey && !e.altKey && !e.isComposing;

export const rememberPicker = <T, Id extends OptionId>(p: PickerBehavior<T, Id>, choice: PickerChoice<T, Id>): Picker<T, Id> => {
  const memory = remember(() => new PickerMemory<T, Id>());
  const [panelId, listId] = [rememberId("panel"), rememberId("list")];
  const read = readerOf(p);
  const labels = selectLabels(p.labels);
  const { multiple, chosen: ids, max } = choice;
  const { active, input, known, trigger } = memory;
  const canChange = p.enabled !== false && !p.readOnly;
  const shape = canChange ? memory.shape.value : null;
  const query = memory.query.value;

  const options = memory.keep(p.options);
  const byId = remember(options, () => new Map(options.map((option) => [read.optionId(option), option])));
  const search = remember(options, () => new OptionSearch<T, Id>(options));
  const found = remember(options, shape && query, p.filter, () => (shape ? listOptions(search.find(query, p.filter, read), read) : NOTHING));

  const chosenIds = new Set(ids);
  const isChosen = (id: Id) => chosenIds.has(id);
  const optionOf = (id: Id): T | undefined => {
    const option = byId.get(id);
    if (option !== undefined) known.set(id, option);
    return option ?? known.get(id);
  };
  const labelOf = (id: Id): string => {
    const option = optionOf(id);
    return option !== undefined ? read.optionLabel(option) : p.labelFor?.(id) ?? String(id);
  };
  const isFull = multiple && max !== undefined && ids.length >= max;
  const isEnabled = (option: T, id: Id) => read.optionEnabled(option) && (!isFull || isChosen(id));

  const canUse = (at: number) => isEnabled(found.options[at], found.ids[at]);
  /** The first one that can be chosen from there on, or -1. */
  const nearest = (from: number, step: 1 | -1): number => {
    for (let at = from; at >= 0 && at < found.ids.length; at += step) if (canUse(at)) return at;
    return -1;
  };
  const wanted = active.value ?? (multiple || query ? null : ids[0] ?? null);
  const wantedAt = wanted === null ? undefined : found.rowOf.get(wanted);
  const activeId = wantedAt !== undefined ? wanted : found.ids[nearest(0, 1)] ?? null;

  const change = (next: Id[]) => choice.onChosen(next, next.map(optionOf).filter((option) => option !== undefined));
  const without = (id: Id) => ids.filter((x) => x !== id);
  const say = (text: string) => { if (trigger.current) announce(input.current ?? trigger.current, text, "polite"); };

  const open = (start = "") => {
    if (!canChange || shape) return;
    memory.query.value = start;
    active.value = null;
    memory.isLoadingMore = false;
    // Safari does not focus a button on click, and this is where the focus comes back to.
    trigger.current?.focus({ preventScroll: true });
    memory.shape.value = p.opensAs === "sheet" || (p.opensAs !== "popup" && isPhone()) ? "sheet" : "popup";
    p.onQueryChange?.(start);
    // Phones only show their keyboard for a focus that comes right with the tap.
    flushSync();
  };
  const close = () => { memory.shape.value = null; };
  const choose = (option: T) => {
    const id = read.optionId(option);
    if (!isEnabled(option, id)) return;
    known.set(id, option);
    if (!multiple) {
      if (!isChosen(id)) change([id]);
      return close();
    }
    active.value = id;
    change(isChosen(id) ? without(id) : [...ids, id]);
  };
  const addable = multiple ? found.ids.filter((id, at) => !isChosen(id) && canUse(at)).slice(0, max === undefined ? undefined : Math.max(0, max - ids.length)) : [];
  const clear = () => {
    if (!canChange || !ids.length) return;
    change([]);
    if (!shape) trigger.current?.focus();
  };
  const remove = (id: Id) => {
    if (!canChange) return;
    say(labels.removed(labelOf(id)));
    change(without(id));
    // The button that was pressed is gone, and the keyboard would start again at the top of the page.
    queueMicrotask(() => {
      flushSync();
      const { activeElement } = document;
      if (!activeElement || activeElement === document.body) trigger.current?.focus({ preventScroll: true });
    });
  };
  const removeLast = () => {
    if (multiple && ids.length) remove(ids[ids.length - 1]);
  };

  const goTo = (at: number) => {
    if (at < 0) return;
    const id = found.ids[at];
    active.value = id;
    flushSync();
    const option = memory.layout?.elementAt(found.rowOf.get(id)!);
    // With what comes before the first one, such as the name of its group.
    if (at === nearest(0, 1)) option?.closest("[data-k-picker-panel]")?.scrollTo({ top: 0 });
    else option?.scrollIntoView({ block: "nearest" });
  };
  const move = (step: 1 | -1) => {
    const at = activeId === null ? -1 : found.ids.indexOf(activeId);
    const next = at < 0 ? -1 : nearest(at + step, step);
    if (next >= 0) return goTo(next);
    // Around the end, but not while more is on its way.
    if (step < 0 || !p.onLoadMore) goTo(step > 0 ? nearest(0, 1) : nearest(found.ids.length - 1, -1));
  };
  const jump = (by: number) => {
    const last = found.ids.length - 1;
    const at = Math.max(0, Math.min(last, (activeId === null ? 0 : found.ids.indexOf(activeId)) + by));
    const step = by > 0 ? 1 : -1;
    const next = nearest(at, step);
    goTo(next >= 0 ? next : nearest(at, step > 0 ? -1 : 1));
  };

  const onSearchKey = (e: KeyboardEvent) => {
    const isCommand = e.ctrlKey || e.metaKey;
    const keys: Record<string, (() => void) | undefined> = {
      ArrowDown: () => move(1),
      ArrowUp: () => (e.altKey ? close() : move(-1)),
      PageDown: () => jump(PAGE),
      PageUp: () => jump(-PAGE),
      // Without Ctrl they belong to the text.
      Home: isCommand ? () => jump(-found.ids.length) : undefined,
      End: isCommand ? () => jump(found.ids.length) : undefined,
      Enter: () => {
        // While a server still looks for the new words, the first option belongs to the old ones.
        if (p.loading && active.value === null && query) return;
        const at = activeId === null ? -1 : found.ids.indexOf(activeId);
        if (at < 0) return;
        choose(found.options[at]);
        // What is typed next is about another choice, so it takes the place of these words.
        if (multiple) input.current?.select();
      },
    };
    const run = keys[e.key];
    if (run) {
      // Also when nothing is chosen: Enter must not send the form around it.
      e.preventDefault();
      run();
    } else if (e.key === "Backspace" && !query && !e.repeat) {
      removeLast();
    }
  };
  const onTriggerKey = (e: KeyboardEvent) => {
    if (e.defaultPrevented || !canChange) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") open();
    else if (isLetter(e)) open(e.key);
    else if ((e.key === "Backspace" || e.key === "Delete") && multiple) removeLast();
    else if ((e.key === "Backspace" || e.key === "Delete") && p.clearable) clear();
    else return;
    e.preventDefault();
  };

  if (!p.loading) memory.isLoadingMore = false;
  const count = found.ids.length;
  const status: Picker<T, Id>["status"] = p.failed && !p.loading ? { kind: "failed", text: labels.failed }
    : p.loading && (!count || !memory.isLoadingMore) ? { kind: "loading", text: labels.loading }
    : count ? { kind: "ready", text: isFull ? labels.limit(max) : labels.results(count, Boolean(p.onLoadMore)) } : { kind: "empty", text: labels.empty };

  return {
    read, labels, memory, panelId, listId, shape, isOpen: shape !== null, query, list: found, activeId, isMultiple: multiple, isFull, max, isChosen, isEnabled, status,
    chosen: ids.map((id) => ({ id, label: labelOf(id), option: optionOf(id), remove: () => remove(id) })),
    optionDomId: (id) => `${listId}-${typeof id === "number" ? "n" : "s"}${encodeURIComponent(String(id))}`,
    hasMore: Boolean(p.onLoadMore), open, close, toggle: () => (shape ? close() : open()), choose, clear, removeLast, addable: addable.length,
    type: (next) => {
      memory.query.value = next;
      active.value = null;
      memory.isLoadingMore = false;
      p.onQueryChange?.(next);
      // The best ones for the new words are at the top, whatever was in view.
      memory.layout?.scrollTo(0, 0);
    },
    chooseShown: () => {
      for (const id of addable) optionOf(id);
      change([...ids, ...addable]);
    },
    loadMore: p.onLoadMore && !p.failed ? () => {
      if (p.loading) return;
      memory.isLoadingMore = true;
      p.onLoadMore!();
    } : undefined,
    retry: p.onRetry, onTriggerKey, onSearchKey,
  };
};
