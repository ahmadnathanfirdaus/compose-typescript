import type { Content } from "../../runtime/composer.ts";
import { Alignment } from "../../style/arrangement.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { Element } from "../../foundation/element.ts";
import { visuallyHidden } from "../../foundation/announcement.ts";
import { TextInput } from "../text/text-input.ts";
import { BasicDialog, type BasicDialogProps } from "./basic-dialog.ts";
import { PickerList, type OptionContent, type PickerListLook } from "./picker-list.ts";
import { plain, usePlainCss } from "./plain.ts";
import type { OptionId } from "./option-source.ts";
import type { PopupPlacement } from "./popup-position.ts";
import { PopupSurface, type PopupMotion } from "./popup-surface.ts";
import { rememberPresence } from "./presence.ts";
import type { Picker } from "./remember-picker.ts";
import type { SelectLabels } from "./select-labels.ts";

/** What the panel can show around the list. */
export interface PickerPanelState {
  isSheet: boolean;
  query: string;
  isLoading: boolean;
  /** No more can be chosen. */
  isFull: boolean;
  chosenCount: number;
  /** How many options `chooseShown` would add. */
  addableCount: number;
  /** Chooses everything that fits what was typed, as far as it is loaded and allowed. Only for several choices. */
  chooseShown: () => void;
  /** Takes every choice away. */
  clear: () => void;
  /** Empties the search field. */
  clearQuery: () => void;
  close: () => void;
  labels: SelectLabels;
}

export interface PickerPanelLook<T> extends PickerListLook<T>, PopupMotion, Pick<PopupPlacement, "side" | "gap"> {
  /** For the box with the search field and the list, as a popup. */
  panelModifier?: ModifierChain;
  /** The same as a sheet on phones: its panel, its scrim, and how both move. */
  sheet?: Pick<BasicDialogProps, "panelModifier" | "scrimModifier" | "enter" | "exit" | "scrimEnter" | "scrimExit" | "animationSpec">;
  /** For the text that people type. */
  searchModifier?: ModifierChain;
  /** Draws what stays above the list while it scrolls, on a background. Call `search` where the field belongs. */
  searchBox?: (search: Content, state: PickerPanelState) => void;
  /** Stays below the list while it scrolls. */
  footer?: (state: PickerPanelState) => void;
  /** In px. A longer list scrolls. */
  maxHeight?: number;
}

const TOP = "--k-picker-top";
const BOTTOM = "--k-picker-bottom";
/** Options are scrolled to where nothing covers them. */
const panelBase = Modifier.attr("data-k-picker-panel", "").css({ "scroll-padding": `var(${TOP},0px) 0 var(${BOTTOM},0px)` })
  // Pressing anywhere but in the search field leaves the focus, and the keyboard of a phone, where it is.
  .on("mousedown", (e: MouseEvent) => { if (!(e.target as HTMLElement).closest("input")) e.preventDefault(); });
/** Stays in place while the options scroll, in the color of the panel, so they do not show through. */
const sticks = (at: "top" | "bottom"): ModifierChain => Modifier.position("sticky", { [at]: 0 }).zIndex(1).css({ background: "inherit" }).attach({
  name: "pickerEdge", value: null,
  setup: (el) => {
    const panel = el.closest<HTMLElement>("[data-k-picker-panel]");
    const update = () => panel?.style.setProperty(at === "top" ? TOP : BOTTOM, `${el.offsetHeight}px`);
    update();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  },
});
const [head, foot] = [sticks("top"), sticks("bottom")];

interface PickerPanelProps<T, Id extends OptionId> {
  picker: Picker<T, Id>;
  look: PickerPanelLook<T>;
  label: string;
  loading: boolean;
  content: OptionContent<T>;
}

/** The search field and the list, in a popup or in a sheet. The focus is in the search field all the time. */
export const PickerPanel = <T, Id extends OptionId>(p: PickerPanelProps<T, Id>): void => {
  const { picker, look, label } = p;
  const { memory, shape, isOpen, panelId } = picker;
  const { input, trigger, box } = memory;
  const presence = rememberPresence(shape === "popup");
  const inSheet = rememberPresence(shape === "sheet");
  const anchor = () => box.current ?? trigger.current;

  /** After what was typed on the closed field. */
  const focusSearch = (): HTMLInputElement | null => {
    const el = input.current;
    el?.focus({ preventScroll: true });
    el?.setSelectionRange(el.value.length, el.value.length);
    return el;
  };
  /** Until it shows, a long list has no sizes to know which options are in view. This way it does before the first frame. */
  const findPlace = () => memory.layout?.scrollBy(0);
  /** On its way up, most of a sheet is below the screen, and so are its options. */
  const findPlaceInSheet = (panel: HTMLElement) => {
    findPlace();
    requestAnimationFrame(() => void Promise.allSettled((panel.getAnimations?.() ?? []).map((animation) => animation.finished)).then(findPlace));
  };
  const onFocusOut = (e: FocusEvent) => {
    const to = e.relatedTarget as Node | null;
    // Tab past the last button goes on with the page.
    if (isOpen && to && !(e.currentTarget as HTMLElement).contains(to)) picker.close();
  };

  if (presence) {
    usePlainCss();
    PopupSurface({
      open: shape === "popup", presence, onDismiss: picker.close, anchor, onlyAnchorKeepsOpen: true, matchAnchorWidth: true, side: look.side, gap: look.gap,
      maxHeight: look.maxHeight, enter: look.enter, exit: look.exit, animationSpec: look.animationSpec, modifier: plain.then(panelBase).then(look.panelModifier),
      attrs: { role: "dialog", "aria-label": label, id: panelId, tabindex: -1 }, on: { focusout: onFocusOut },
      onShown: (popup) => {
        findPlace();
        focusSearch();
        return () => { if (popup.contains(document.activeElement)) trigger.current?.focus({ preventScroll: true }); };
      },
    }, () => PanelContent({ ...p, isSheet: false }));
  }
  if (inSheet) {
    const { panelModifier, ...motion } = look.sheet ?? {};
    BasicDialog({
      ...motion, open: shape === "sheet", onDismissRequest: picker.close, label, contentAlignment: Alignment.BottomCenter, modifier: Modifier.id(panelId),
      panelModifier: Modifier.fillMaxWidth().then(panelBase).then(panelModifier), initialFocus: focusSearch, onShown: findPlaceInSheet,
    }, () => PanelContent({ ...p, isSheet: true }));
  }
};

const PanelContent = <T, Id extends OptionId>(p: PickerPanelProps<T, Id> & { isSheet: boolean }): void => {
  const { picker, look, label, content } = p;
  const { labels, status, query, chosen, activeId, list } = picker;
  const state: PickerPanelState = {
    isSheet: p.isSheet, query, isLoading: p.loading, isFull: picker.isFull, chosenCount: chosen.length, addableCount: picker.addable, chooseShown: picker.chooseShown,
    clear: picker.clear, clearQuery: () => picker.type(""), close: picker.close, labels,
  };
  const hasOptions = list.ids.length > 0;
  const search = () => TextInput({
    tag: "input", inputRef: picker.memory.input, modifier: look.searchModifier ?? Modifier, value: query, onValueChange: picker.type,
    attrs: {
      type: "text", role: "combobox", "aria-label": labels.search, placeholder: labels.search, autocomplete: "off", spellcheck: "false", enterkeyhint: "done",
      "aria-autocomplete": "list", "aria-haspopup": "listbox", "aria-expanded": String(hasOptions) as "true", "aria-controls": hasOptions ? picker.listId : null,
      "aria-activedescendant": activeId === null ? null : picker.optionDomId(activeId),
    },
    on: { keydown: picker.onSearchKey },
  });
  Element("div", { modifier: head }, () => (look.searchBox ? look.searchBox(search, state) : search()));
  PickerList({ picker, look, label, content });
  if (look.footer) Element("div", { modifier: foot }, () => look.footer!(state));
  // Always there, because screen readers only announce changes inside an existing role=status.
  Element("span", { modifier: visuallyHidden, attrs: { role: "status" }, text: status.text });
};
