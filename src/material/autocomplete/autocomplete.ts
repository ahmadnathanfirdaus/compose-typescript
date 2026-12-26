import {
  BasicCombobox, Element, findMatches, flushSync, key, LocalSelectLabels, Modifier, mutableStateOf, onReached, remember, type Content, type ModifierChain, type OptionId, type OptionReaders, type OptionSource, type OptionState,
  type SearchableOption,
} from "../../framework.ts";
import { Chip } from "../chip/index.ts";
import { isEnabledHere } from "../form/enabled.ts";
import { DROP_DOWN } from "../form/glyphs.ts";
import { CLOSE } from "../icon/glyphs.ts";
import { SvgIcon } from "../icon/svg-icon.ts";
import { lookFor, type Look } from "../look/customize.ts";
import { IconButton } from "../button/icon-button.ts";
import { groupHeading, listLook, rowLook } from "../select/list-look.ts";
import { FieldFrame, type FrameProps } from "../text-field/field-frame.ts";
import { geometryOf, type FieldColors, type FieldDefaults, type FieldParts } from "../text-field/field-look.ts";
import { Colors, dense } from "../theme/theme.ts";
import { InheritText } from "../typography/inherited-text.ts";

/**
 * `selected` is the color behind chosen options. `list` floats below the field, `option` is one of its rows, `group` the name above some,
 * and `match` what was typed. `clear` and `arrow` are the buttons at the end, and `chip` is one of several choices.
 */
export interface AutocompleteDefaults extends Look<FieldColors | "selected", FieldParts | "arrow" | "clear" | "chip" | "list" | "option" | "group" | "match">, FieldDefaults {
  /** As wide as what is around it. Default: true */
  fullWidth?: boolean;
  /** Shows what was typed in bold. */
  highlightMatches?: boolean;
  /** Leaves chosen options out of the list. */
  filterSelectedOptions?: boolean;
  /** At most this many chips while nobody is in the field. The rest is a number. */
  limitTags?: number;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { autocomplete: AutocompleteDefaults }
}
/** Without `optionId` and `optionLabel`: a text, or an object with an `id` and a `label`. */
export type AutocompleteOption<Id extends OptionId = OptionId> = string | SearchableOption<Id>;
/** Words for people and for screen readers. Those that nobody gives come from LocalSelectLabels, or are in English. */
export interface AutocompleteLabels {
  open: string;
  close: string;
  clear: string;
  loading: string;
  /** Nothing fits. */
  empty: string;
  failed: string;
  /** Read aloud while typing. */
  results: (count: number, hasMore: boolean) => string;
  /** Of the button on a chip. */
  remove: (label: string) => string;
}
const ENGLISH: AutocompleteLabels = {
  open: "Open", close: "Close", clear: "Clear", loading: "Loading\u2026", empty: "No options", failed: "This could not be loaded", results: (count) => `${count} ${count === 1 ? "option" : "options"}`, remove: (label) => `Remove ${label}`,
};

export interface AutocompleteOptions<T, Id extends OptionId> extends Omit<FrameProps, "colors" | "parts">, AutocompleteDefaults, OptionReaders<T, Id>, Omit<OptionSource<T>, "onRetry"> {
  /** Shows while the field is empty and people are in it. */
  placeholder?: string;
  /** The label of a chosen id whose option is not in `options`, e.g. because it comes from a server. */
  labelFor?: (id: Id) => string | undefined;
  /** Something is always chosen, so there is no button that takes the choice away. */
  disableClearable?: boolean;
  /** Draws an option. By default its icon, its label, and its description. */
  optionContent?: (option: T, state: OptionState) => void;
  /** At most this many options are in the list. Typing finds the others. Default: 100 */
  maxOptions?: number;
  /** Words for people and for screen readers. The rest comes from LocalSelectLabels, or is in English. */
  labels?: Partial<AutocompleteLabels>;
  /** Shows the choice, but nobody can change it. */
  readOnly?: boolean;
  /** Takes the focus when it appears. At most one per page or dialog. */
  autofocus?: boolean;
  /** Forms send the id under this name, and several ids as several entries. */
  name?: string;
  /** Called when people leave the field. */
  onBlur?: () => void;
}
/** One of the options. A text that is none of them goes away when people leave the field. */
export interface OneChoiceProps<T, Id extends OptionId> extends AutocompleteOptions<T, Id> {
  /** Several choices, shown as chips. Default: false */
  multiple?: false;
  /** Any text may stay in the field, and the options only help. Default: false */
  freeSolo?: false;
  /** The id of the choice, null for none. A list with `multiple`, and a text with `freeSolo`. */
  value: Id | null;
  /** Gets the new value, and the option when there is only one choice. */
  onValueChange: (id: Id | null, option: T | null) => void;
}
/** Several of the options, shown as chips. */
export interface SeveralChoicesProps<T, Id extends OptionId> extends AutocompleteOptions<T, Id> {
  multiple: true;
  freeSolo?: false;
  value: readonly Id[];
  onValueChange: (ids: Id[]) => void;
}
/** Any text. The options only help. */
export interface FreeTextProps<T, Id extends OptionId> extends AutocompleteOptions<T, Id> {
  multiple?: false;
  freeSolo: true;
  value: string;
  onValueChange: (text: string, option: T | null) => void;
}
/** Several texts. Enter adds the one that was typed. */
export interface FreeTextsProps<T, Id extends OptionId> extends AutocompleteOptions<T, Id> {
  multiple: true;
  freeSolo: true;
  value: readonly string[];
  onValueChange: (texts: string[]) => void;
}
export type AutocompleteProps<T, Id extends OptionId> = OneChoiceProps<T, Id> | SeveralChoicesProps<T, Id> | FreeTextProps<T, Id> | FreeTextsProps<T, Id>;

type Reader<T, Id extends OptionId> = Required<Omit<OptionReaders<T, Id>, "optionSearchText">> & Pick<OptionReaders<T, Id>, "optionSearchText">;
const readerOf = <T, Id extends OptionId>(p: OptionReaders<T, Id>): Reader<T, Id> => {
  // Objects of the app can have a field with one of these names that means something else.
  const plain = (option: T): Partial<SearchableOption<Id>> => (typeof option === "string" ? { id: option as unknown as Id, label: option } : p.optionId ? {} : (option as Partial<SearchableOption<Id>>));
  return {
    optionId: p.optionId ?? ((o) => plain(o).id!), optionLabel: p.optionLabel ?? ((o) => plain(o).label!), optionDescription: p.optionDescription ?? ((o) => plain(o).description), optionIcon: p.optionIcon ?? ((o) => plain(o).icon),
    optionEnabled: p.optionEnabled ?? ((o) => plain(o).enabled !== false), optionGroup: p.optionGroup ?? ((o) => plain(o).group), optionSearchText: p.optionSearchText,
  };
};
/** Groups in the order in which they first appear, with everything that belongs to them. */
const grouped = <T>(options: readonly T[], groupOf: (option: T) => string | undefined): readonly T[] => {
  const groups = new Map<string | undefined, T[]>();
  for (const option of options) groups.set(groupOf(option), [...(groups.get(groupOf(option)) ?? []), option]);
  return groups.size > 1 ? [...groups.values()].flat() : options;
};
const contains = (text: string, query: string): boolean => query.trim().split(/\s+/).every((word) => findMatches(text, word).length > 0);

/** The text with every word of the query in bold. */
const Highlighted = (text: string, query: string, modifier?: ModifierChain): void => {
  const letters = [...text];
  let at = 0;
  Element("span", {}, () => {
    for (const [start, end] of findMatches(text, query)) {
      if (start > at) Element("span", { text: letters.slice(at, start).join("") });
      Element("mark", { modifier: Modifier.css({ "background-color": "transparent", color: "inherit", "font-weight": "700" }).overrideWith(modifier), text: letters.slice(start, end).join("") });
      at = end;
    }
    if (at < letters.length) Element("span", { text: letters.slice(at).join("") });
  });
};

const NOTE = Modifier.padding({ vertical: 14, horizontal: 16 }).color(Colors.textSecondary);
const buttonLook = Modifier.css({ "flex-shrink": "0", "margin-inline-end": "-2px" });

type IdOf<O> = O extends string ? string : O extends { id: infer Id extends OptionId } ? Id : never;
interface Autocomplete {
  // First, so TypeScript knows what `optionId` gets. With several choices the list of ids would be taken for one id, so they are on their own.
  <T, Id extends OptionId>(p: SeveralChoicesProps<T, Id> & Required<Pick<OptionReaders<T, Id>, "optionId" | "optionLabel">>): void;
  <T, Id extends OptionId>(p: AutocompleteProps<T, Id> & Required<Pick<OptionReaders<T, Id>, "optionId" | "optionLabel">>): void;
  <O extends AutocompleteOption<any>>(p: AutocompleteProps<O, IdOf<O>>): void;
}
/**
 * A text field with a list to choose from. What is typed looks through the list, the arrow keys walk through it, Enter chooses, and Escape
 * closes it. It knows the choice by its id:
 *
 *   Autocomplete({ label: "City", options: [{ id: 1, label: "Bandung" }], ...form.field("cityId") });
 *   Autocomplete({ label: "Guests", multiple: true, options: people, optionId: (x) => x.email, optionLabel: (x) => x.name, value, onValueChange });
 *   Autocomplete({ label: "Tags", multiple: true, freeSolo: true, options: ["new", "sale"], value, onValueChange });
 *
 * For options from a server, spread rememberRemoteOptions() into it. With several choices the list stays open.
 */
export const Autocomplete: Autocomplete = <T, Id extends OptionId>(props: AutocompleteProps<T, Id>): void => {
  const p = { ...props, ...lookFor("autocomplete", props) } as AutocompleteProps<T, Id>;
  const { parts = {}, variant = "outlined", size = "medium", fullWidth = true, freeSolo = false, multiple = false, limitTags } = p;
  const enabled = isEnabledHere(p.enabled);
  const canChange = enabled && !p.readOnly;
  const read = readerOf<T, Id>(p);
  const labels = { ...ENGLISH, ...LocalSelectLabels.current, ...p.labels };
  /** What is being typed, null while the field shows the choice. */
  const typed = remember(() => mutableStateOf<string | null>(null));
  /** Chosen options stay known when a server sends others. */
  const known = remember(() => new Map<Id, string>());

  // For free texts, a text is its own id.
  const idOf = (option: T): Id => (freeSolo ? (read.optionLabel(option) as Id) : read.optionId(option));
  for (const option of p.options) known.set(idOf(option), read.optionLabel(option));
  const labelOf = (id: Id): string => known.get(id) ?? p.labelFor?.(id) ?? String(id);
  const chosen = (multiple ? p.value : p.value === null || p.value === "" ? [] : [p.value]) as readonly Id[];
  const isChosen = (option: T) => chosen.includes(idOf(option));
  const chosenText = multiple || !chosen.length ? "" : labelOf(chosen[0]);
  const text = typed.value ?? chosenText;

  const change = (next: readonly Id[], option: T | null = null) => {
    if (p.multiple) (p.onValueChange as (ids: readonly Id[]) => void)(next);
    else (p.onValueChange as (id: Id | null | string, option: T | null) => void)(next[0] ?? (freeSolo ? "" : null), option);
  };
  const remove = (id: Id) => change(chosen.filter((x) => x !== id));
  const removeChip = (id: Id, inputId: string) => {
    remove(id);
    // Without this, the keyboard would start again at the top of the page when the last one is gone.
    queueMicrotask(() => {
      flushSync();
      if (!document.activeElement || document.activeElement === document.body) document.getElementById(inputId)?.focus({ preventScroll: true });
    });
  };
  const onType = (next: string) => {
    if (freeSolo && !multiple) return change([next as Id]);
    typed.value = next === chosenText ? null : next;
    // Nothing is left of the choice.
    if (next === "" && chosenText && !p.disableClearable) change([]);
  };
  const addTyped = () => {
    const next = text.trim();
    typed.value = null;
    if (next && !chosen.includes(next as Id)) change([...chosen, next as Id]);
  };

  const { filter = "contains" } = p;
  const options = grouped(p.filterSelectedOptions ? p.options.filter((option) => !isChosen(option)) : p.options, read.optionGroup);
  const hasGroups = options.some((option) => read.optionGroup(option) !== undefined);
  const hasMore = p.onLoadMore !== undefined;
  const canClear = canChange && !p.disableClearable && (chosen.length > 0 || text !== "");
  const hasArrow = !freeSolo;
  const { side, top, bottom, steps } = geometryOf(p);
  const [small, isStandard] = [size === "small", variant === "standard"];
  // Chips take some of the room around the text, so one line of them is as high as a text. The box has `inset`, and the text the rest.
  const gap = small ? 6 : 9;
  const inset = variant === "filled" ? { top: 19, bottom: small ? 1 : 0, start: 8 } : isStandard ? { top: 0, bottom: 1, start: 0 } : { top: gap, bottom: gap, start: gap };
  const input = { top: top - inset.top, bottom: bottom - inset.bottom };
  const buttons = (!p.disableClearable && canChange ? 26 : 0) + (hasArrow ? 26 : 0);

  FieldFrame({ ...p, fullWidth, endAdornment: undefined }, enabled, chosen.length > 0, ({ field, modifier, around }) => {
    const box = Modifier.css({
      "flex-wrap": multiple ? "wrap" : "nowrap", "padding-top": dense(inset.top, steps), "padding-bottom": `max(0px, ${dense(inset.bottom, inset.bottom >= 6 ? steps : 0)})`, "padding-inline-start": `${p.startAdornment === undefined ? inset.start : 0}px`,
      "padding-inline-end": `${buttons + (buttons ? 4 : 0) + (isStandard ? 0 : 9)}px`,
    });
    BasicCombobox<T>({
      accepts: freeSolo ? "any" : "listed", chosenText, value: text, onValueChange: onType, options, optionText: read.optionLabel, optionKey: idOf, optionEnabled: read.optionEnabled, isSelected: isChosen, multiple,
      filter: filter === "contains" ? (option, query) => contains(read.optionSearchText?.(option) ?? `${read.optionLabel(option)} ${read.optionDescription(option) ?? ""}`, query) : filter, onQueryChange: p.onQueryChange,
      onSelect: (option) => {
        typed.value = null;
        known.set(idOf(option), read.optionLabel(option));
        if (!multiple) change([idOf(option)], option);
        else if (isChosen(option)) remove(idOf(option));
        else change([...chosen, idOf(option)]);
      },
      onRemoveLast: canChange && multiple && chosen.length ? () => remove(chosen[chosen.length - 1]) : undefined, onSubmit: multiple && freeSolo ? addTyped : undefined,
      loading: p.loading, loadingText: labels.loading, emptyText: p.failed ? labels.failed : freeSolo ? undefined : labels.empty, resultsText: (count) => labels.results(count, hasMore), maxOptions: p.maxOptions,
      field, enabled, readOnly: p.readOnly, autofocus: p.autofocus, required: p.required && !chosen.length, placeholder: (multiple && chosen.length ? undefined : p.placeholder) || " ", name: freeSolo && !multiple ? p.name : undefined,
      onBlur: () => { if (multiple && freeSolo) typed.value = null; p.onBlur?.(); },
      modifier: modifier.then(fullWidth ? Modifier.fillMaxWidth() : undefined).then(p.contentPadding === undefined ? box : undefined).overrideWith(parts.field),
      inputModifier: Modifier.css({
        "background-color": "transparent", height: "auto", "min-height": "1.4375em", "box-sizing": "content-box", "text-overflow": "ellipsis", width: "0", "min-width": "30px", flex: "1 1 0",
        padding: `${input.top}px 4px ${input.bottom}px ${isStandard ? 0 : side - inset.start}px`,
      }).overrideWith(parts.input),
      matchFieldWidth: true, listModifier: listLook(1).padding({ vertical: 8 }).css({ "max-height": "40vh" }).overrideWith(parts.list),
      optionModifier: (_, state) => rowLook(state, { color: p.colors?.selected, indent: hasGroups ? 24 : 16, modifier: parts.option }), optionGroup: hasGroups ? read.optionGroup : undefined, groupHeading: groupHeading(-8, parts.group),
      statusContent: ({ text: status }) => Element("div", { modifier: NOTE, text: status ?? "" }),
      listBox: (list) => {
        list();
        if (p.onLoadMore) Element("div", { modifier: onReached(p.options.length, 240, p.onLoadMore) });
      },
      decorationBox: (control, { isExpanded, isFocused, toggle }) => around(() => {
        if (multiple) {
          const shown = limitTags !== undefined && !isFocused ? chosen.slice(0, limitTags) : chosen;
          for (const id of shown) {
            key(`${typeof id} ${id}`, () => Chip({
              label: labelOf(id), size: p.size, enabled, modifier: Modifier.margin(small ? 2 : 3).css({ "max-width": `calc(100% - ${small ? 4 : 6}px)` }).overrideWith(parts.chip),
              ...(canChange && { onDelete: () => removeChip(id, field.id!), deleteLabel: labels.remove(labelOf(id)) }),
            }));
          }
          if (shown.length < chosen.length) Element("span", { modifier: Modifier.margin(small ? 2 : 3), text: `+${chosen.length - shown.length}` });
        }
        control();
        Element("div", { modifier: Modifier.position("absolute").css({ "inset-inline-end": isStandard ? "0" : "9px", top: "50%", translate: "0 -50%", display: "flex" }) }, () => {
          const button = (name: string, icon: string, own: ModifierChain, onClick: () => void) => {
            IconButton({ contentDescription: name, enabled: canChange, onClick, modifier: buttonLook.attrs({ tabindex: -1 }).then(own) }, () => SvgIcon(icon, { fontSize: icon === CLOSE ? "small" : "medium" }));
          };
          if (!p.disableClearable && canChange) {
            button(labels.clear, CLOSE, Modifier.padding(4).attr("data-m-clear", "").css({ visibility: canClear ? "var(--m-clear,hidden)" : "hidden" }).overrideWith(parts.clear), () => { typed.value = null; p.onQueryChange?.(""); change([]); });
          }
          if (hasArrow) button(isExpanded ? labels.close : labels.open, DROP_DOWN, Modifier.padding(2).css({ rotate: isExpanded ? "180deg" : "0deg" }).overrideWith(parts.arrow), toggle);
        });
        if (p.name && enabled && !(freeSolo && !multiple)) for (const id of chosen.length ? chosen : [""]) key(id, () => Element("input", { attrs: { type: "hidden", name: p.name, value: String(id), disabled: multiple && !chosen.length } }));
      }),
    }, (option, state) => InheritText(() => {
      if (p.optionContent) return p.optionContent(option, state);
      const [icon, more] = [read.optionIcon(option), read.optionDescription(option)];
      const words = (value: string) => (p.highlightMatches ? Highlighted(value, state.query, parts.match) : Element("span", { text: value }));
      if (icon) Element("span", { modifier: Modifier.css({ display: "inline-flex", "flex-shrink": "0", "margin-inline-end": "16px" }) }, icon as Content);
      Element("span", { modifier: Modifier.css({ display: "grid", "min-width": "0" }) }, () => {
        words(read.optionLabel(option));
        if (more) Element("span", { modifier: Modifier.color(Colors.textSecondary).css({ "font-size": "0.875rem" }) }, () => words(more));
      });
    }));
  });
};
