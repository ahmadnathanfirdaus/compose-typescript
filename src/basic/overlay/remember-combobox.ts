import { remember, rememberId } from "../../runtime/remember.ts";
import { mutableStateOf } from "../../runtime/state.ts";
import { TypeAhead } from "../tree/tree-keys.ts";
import { ComboboxState } from "./combobox-state.ts";
import { containsWords, samePlainText } from "./search-text.ts";

/** What a text field with a list of suggestions does, whatever it looks like. */
export interface ComboboxBehavior<T> {
  /** The text in the field. It is not the choice: a text can belong to several options, or to none. */
  value: string;
  onValueChange: (value: string) => void;
  /** What can be chosen. For suggestions from a server see rememberSuggestions(), and set filter to "none". */
  options: readonly T[];
  /** The text of an option, for the field and for filtering. */
  optionText?: (option: T) => string;
  /** Unique per option. The text by default. */
  optionKey?: (option: T) => string | number;
  optionEnabled?: (option: T) => boolean;
  /** Marks the chosen ones. */
  isSelected?: (option: T) => boolean;
  onSelect: (option: T) => void;
  /**
   * "any" accepts every text and only makes suggestions. "listed" goes back to the last chosen option when the text is
   * not one of them. "select" cannot be typed in, only opened.
   */
  accepts?: "any" | "listed" | "select";
  /** For "listed": the text of the choice, which the field goes back to. By default the one that was chosen here last. */
  chosenText?: string;
  /** Which options fit the text. "contains" looks for every word, without regard to accents and capitals. */
  filter?: "contains" | "none" | ((option: T, query: string) => boolean);
  /** What was typed, also "" when the list opens. rememberRemoteOptions() does everything that a server needs. */
  onQueryChange?: (query: string) => void;
  /** The list stays open and the text is cleared after choosing. onSelect then adds or removes the option. */
  multiple?: boolean;
  /** Backspace in an empty field. */
  onRemoveLast?: () => void;
  loading?: boolean;
  /** Shown and read aloud while loading, e.g. "Searching…". */
  loadingText?: string;
  /** Shown when nothing fits. Without it the list stays closed. */
  emptyText?: string;
  /** Read aloud when the list changes, e.g. (count) => `${count} results`. */
  resultsText?: (count: number) => string;
  enabled?: boolean;
  /** Can be read and copied, but not changed. */
  readOnly?: boolean;
  /** Enter while no option is highlighted. */
  onSubmit?: () => void;
  /** At most this many options are drawn. */
  maxOptions?: number;
}

export interface ComboboxOption<T> {
  option: T;
  /** The id of its element. */
  id: string;
  /** Highlighted with the arrow keys. */
  isActive: boolean;
  isSelected: boolean;
  isEnabled: boolean;
  choose: () => void;
}
export interface Combobox<T> {
  listId: string;
  expanded: boolean;
  /** What was typed. Empty when the list was opened without typing, because it then shows everything. */
  query: string;
  options: ComboboxOption<T>[];
  /** What is read aloud, and shown while there are no options. */
  status: string | undefined;
  /** For the <input>. */
  attributes: Record<"aria-autocomplete" | "aria-haspopup" | "aria-expanded" | "aria-controls" | "aria-activedescendant", string | null>;
  isFixed: boolean;
  onType: (text: string) => void;
  onClick: () => void;
  onBlur: () => void;
  onKeyDown: (e: KeyboardEvent) => void;
  close: () => void;
}

export const rememberCombobox = <T>(p: ComboboxBehavior<T>): Combobox<T> => {
  const { accepts = "any", filter = "contains", multiple = false, optionText = String, maxOptions = 100, value, enabled = true } = p;
  const listId = rememberId("list");
  const combobox = remember(() => new ComboboxState(listId));
  const open = remember(() => mutableStateOf(false));
  /** Opened without typing, the list shows everything: people want to see what else there is. */
  const isTyping = remember(() => mutableStateOf(false));
  const chosen = remember(() => ({ text: value }));
  const letters = remember(() => ({ typed: new TypeAhead() }));
  if (p.chosenText !== undefined) chosen.text = p.chosenText;

  const isFixed = accepts === "select";
  const query = isTyping.value && !isFixed ? value : "";
  const fits = (o: T): boolean =>
    filter === "none" || !query.trim() || (filter === "contains" ? containsWords(optionText(o), query) : filter(o, query));
  const options = p.options.filter(fits).slice(0, maxOptions);
  const ids = options.map((o) => `${listId}-${encodeURIComponent(String(p.optionKey?.(o) ?? optionText(o)))}`);
  const active = combobox.active.value;
  const highlighted = active !== null && ids.includes(active) ? active : null;
  const expanded = open.value && enabled && (options.length > 0 || Boolean(p.loading || p.emptyText));

  const show = () => {
    if (open.value || !enabled || p.readOnly) return;
    isTyping.value = false;
    open.value = true;
    p.onQueryChange?.("");
  };
  /** The arrow keys go on from what is chosen, as in a <select>. */
  const startAtChosen = () => {
    if (!isFixed || combobox.active.value !== null) return;
    const at = options.findIndex((o) => p.isSelected?.(o));
    if (at >= 0) combobox.active.value = ids[at];
  };
  const close = () => {
    open.value = false;
    isTyping.value = false;
    // The next word begins anew.
    letters.typed = new TypeAhead();
    combobox.reset();
  };
  const choose = (option: T) => {
    chosen.text = multiple ? "" : optionText(option);
    p.onValueChange(chosen.text);
    p.onSelect(option);
    isTyping.value = false;
    if (!multiple) close();
  };
  /** Leaving the field, or Enter without a highlighted option. */
  const settle = () => {
    if (accepts !== "listed" || samePlainText(value, chosen.text)) return;
    const match = p.options.find((o) => samePlainText(optionText(o), value));
    if (match !== undefined && p.optionEnabled?.(match) !== false) choose(match);
    else p.onValueChange(chosen.text);
  };

  /** Keys of a field that cannot be typed in, as in a <select>. */
  const onSelectKey = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return;
    e.preventDefault();
    if (e.key === " ") {
      if (expanded) combobox.choose();
      else {
        show();
        startAtChosen();
      }
      return;
    }
    // The option that starts with these letters, or the next one for the same letter again.
    const found = letters.typed.find(e.key, options.map(optionText), highlighted ? ids.indexOf(highlighted) : ids.length - 1);
    show();
    if (found >= 0) combobox.highlight(ids[found]);
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!expanded) {
        show();
        startAtChosen();
      } else if (e.altKey && e.key === "ArrowUp") close();
      else {
        startAtChosen();
        combobox.move(e.key === "ArrowDown" ? 1 : -1);
      }
    } else if (isFixed && expanded && (e.key === "Home" || e.key === "End")) {
      e.preventDefault();
      combobox.reset();
      combobox.move(e.key === "Home" ? 1 : -1);
    } else if (e.key === "Enter") {
      if (expanded && combobox.choose()) return e.preventDefault();
      // It opens, as Space does. Nothing was typed that could be sent.
      if (isFixed && !expanded && !p.onSubmit) {
        e.preventDefault();
        show();
        startAtChosen();
        return;
      }
      settle();
      if (!p.onSubmit) return;
      e.preventDefault();
      close();
      p.onSubmit();
    } else if (e.key === "Backspace" && !value) {
      p.onRemoveLast?.();
    } else if (isFixed) {
      onSelectKey(e);
    }
  };

  return {
    listId, expanded, query, isFixed, close, onKeyDown,
    options: options.map((option, i) => ({
      option, id: ids[i], isActive: ids[i] === highlighted, isSelected: p.isSelected?.(option) ?? false, isEnabled: p.optionEnabled?.(option) !== false,
      choose: () => choose(option),
    })),
    status: p.loading ? p.loadingText : options.length ? p.resultsText?.(options.length) : p.emptyText,
    attributes: {
      "aria-autocomplete": isFixed ? "none" : "list", "aria-haspopup": "listbox", "aria-expanded": String(expanded),
      "aria-controls": expanded ? listId : null, "aria-activedescendant": expanded ? highlighted : null,
    },
    onType: (text) => {
      p.onValueChange(text);
      p.onQueryChange?.(text);
      combobox.reset();
      open.value = true;
      isTyping.value = true;
    },
    onClick: () => (open.value && isFixed ? close() : show()),
    onBlur: () => {
      settle();
      close();
    },
  };
};
