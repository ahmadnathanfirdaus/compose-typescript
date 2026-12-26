import type { ElementRef } from "../../host/types.ts";
import { collectItems } from "../../lazy/lazy-items.ts";
import { LazyLayout, type LazyConfig, type LazyListener } from "../../lazy/lazy-layout.ts";
import { flowPlacer } from "../../lazy/lazy-placer.ts";
import { lazyAttachment } from "../../lazy/lazy-list.ts";
import { onReached } from "../../paging/reached.ts";
import { key } from "../../runtime/composer.ts";
import { DisposableEffect, SideEffect } from "../../runtime/effects.ts";
import { remember } from "../../runtime/remember.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { Element } from "../../foundation/element.ts";
import type { OptionLook, OptionState } from "./combobox-list.ts";
import type { OptionRow } from "./option-list.ts";
import type { OptionId } from "./option-source.ts";
import type { Picker } from "./remember-picker.ts";
import type { SelectLabels } from "./select-labels.ts";

export interface PickerListLook<T> extends Omit<OptionLook<T>, "optionGroup"> {
  /** Draws the line that shows while loading, when nothing fits, and when loading failed. Its text by default. */
  statusContent?: (status: PickerStatus) => void;
  /** For the element around the options. */
  listModifier?: ModifierChain;
}
export interface PickerStatus {
  /** "more" is for the next options, below those that are there. */
  kind: "loading" | "more" | "empty" | "failed";
  text: string;
  query: string;
  retry?: () => void;
  labels: SelectLabels;
}
export type OptionContent<T> = (option: T, state: OptionState) => void;

/** Up to this many are always on the page. Of longer lists, only those near the visible part. */
const MINIMUM = 60;
/** Rows above the chosen one, so people see where in the list they are. */
const ABOVE = 2;
const NEAR_END = 240;
const nobody: LazyListener = { report: () => {}, setMoving: () => {} };
const list = Modifier.position("relative").css({ display: "flex", "flex-direction": "column" });
const contents = Modifier.css({ display: "contents" });
const nameOf = <T, Id extends OptionId>(row: OptionRow<T, Id>): string => ("group" in row ? `group ${row.group}` : `${typeof row.id} ${row.id}`);

interface PickerListProps<T, Id extends OptionId> {
  picker: Picker<T, Id>;
  look: PickerListLook<T>;
  label: string;
  content: OptionContent<T>;
}

export const PickerList = <T, Id extends OptionId>(p: PickerListProps<T, Id>): void => {
  const { picker, label } = p;
  const { memory, activeId, status, isMultiple, loadMore } = picker;
  const { rows, ids, rowOf } = picker.list;
  const layout = remember(() => {
    const first = new LazyLayout(nobody);
    const row = activeId === null ? 0 : rowOf.get(activeId)!;
    if (row > ABOVE) first.scrollTo(row - ABOVE, 0);
    return first;
  });
  DisposableEffect(layout, () => {
    memory.layout = layout;
    return () => { if (memory.layout === layout) memory.layout = null; };
  });
  const items = remember(rows, () => collectItems((scope) => scope.items(rows, { key: nameOf }, () => {})));
  const config: LazyConfig = { items, placer: flowPlacer, axis: "vertical", isBoxed: false, initialCount: MINIMUM, minimum: MINIMUM, keepAll: false, isQuietWhenShort: true };

  if (status.kind !== "ready" && !(status.kind === "loading" && ids.length)) Status(p, status.kind, status.text);
  if (ids.length) {
    Element("div", {
      modifier: list.css({ "overflow-anchor": rows.length > MINIMUM ? "none" : "auto" }).attach(lazyAttachment(layout)).then(p.look.listModifier),
      attrs: { role: "listbox", id: picker.listId, "aria-label": label, "aria-multiselectable": isMultiple ? "true" : null },
    }, () => Rows({ ...p, layout, config }));
  }
  if (loadMore) Element("div", { modifier: onReached(`${ids.length} ${status.kind}`, NEAR_END, loadMore) });
  if (memory.isLoadingMore && ids.length) Status(p, "more", picker.labels.loading);
};

const Status = <T, Id extends OptionId>({ picker, look }: PickerListProps<T, Id>, kind: PickerStatus["kind"], text: string): void => {
  const retry = kind === "failed" ? picker.retry : undefined;
  // Loading is read aloud from the status in the panel. The others can hold a button.
  Element("div", { attrs: { "aria-hidden": kind === "loading" || kind === "more" ? "true" : null } }, () => {
    if (look.statusContent) return look.statusContent({ kind, text, query: picker.query, retry, labels: picker.labels });
    Element("span", { text });
    if (retry) Element("button", { attrs: { type: "button" }, text: picker.labels.retry, on: { click: retry } });
  });
};

interface RowsProps<T, Id extends OptionId> extends PickerListProps<T, Id> {
  layout: LazyLayout;
  config: LazyConfig;
}
/** On its own, so scrolling does not run anything else again. */
const Rows = <T, Id extends OptionId>(p: RowsProps<T, Id>): void => {
  const { picker, layout, config } = p;
  const { rows, options, ids } = picker.list;
  const total = ids.length;
  const setSize = !layout.isLazy && total <= MINIMUM && !picker.hasMore ? null : picker.hasMore ? -1 : total;

  /** Rows of one group, as far as they are on the page. */
  const parts: { name: string | undefined; draw: (() => void)[] }[] = [];
  for (const slot of layout.compose(config)) {
    const row = rows[slot.place];
    const name = "group" in row ? row.group : picker.read.optionGroup(row.option);
    if (!parts.length || parts.at(-1)!.name !== name) parts.push({ name, draw: [] });
    parts.at(-1)!.draw.push(() => key(slot.id, () => {
      if ("group" in row) Heading(slot.element, row.group, p.look.groupHeading);
      else Option(p, slot.element, options[row.index], row.id, row.index, setSize);
    }));
  }
  for (const { name, draw } of parts) {
    const all = () => { for (const one of draw) one(); };
    if (name === undefined) key("no group", all);
    else key(`group ${name}`, () => Element("div", { modifier: contents, attrs: { role: "group", "aria-label": name } }, all));
  }
  SideEffect(() => layout.committed());
};

const Heading = (ref: ElementRef, name: string, draw: ((name: string) => void) | undefined): void => {
  // The group around it has the same name.
  Element("div", { ref, attrs: { "aria-hidden": "true" } }, () => {
    if (draw) draw(name);
    else Element("span", { text: name });
  });
};

const Option = <T, Id extends OptionId>({ picker, look, content }: PickerListProps<T, Id>, ref: ElementRef, option: T, id: Id, index: number, setSize: number | null): void => {
  const state: OptionState = { isActive: id === picker.activeId, isSelected: picker.isChosen(id), isEnabled: picker.isEnabled(option, id), query: picker.query };
  const { optionModifier } = look;
  Element("div", {
    ref, modifier: typeof optionModifier === "function" ? optionModifier(option, state) : optionModifier,
    attrs: {
      role: "option", id: picker.optionDomId(id), "aria-selected": String(state.isSelected) as "true", "aria-disabled": state.isEnabled ? null : "true",
      "aria-setsize": setSize, "aria-posinset": setSize === null ? null : index + 1,
    },
    on: { click: () => picker.choose(option) },
  }, () => content(option, state));
};
