import { flushSync, type Content } from "../../runtime/composer.ts";
import { CompositionLocalProvider } from "../../runtime/composition-local.ts";
import { DisposableEffect } from "../../runtime/effects.ts";
import { remember, rememberElementRef, rememberId, rememberUpdatedState } from "../../runtime/remember.ts";
import { widgetCss } from "../../style/css-registry.ts";
import { Modifier, px, type Size } from "../../style/modifier.ts";
import { Colors, Shapes } from "../../style/theme.ts";
import { IconButton } from "../button/button.ts";
import { Element, type WithModifier } from "../element.ts";
import { Icon } from "../media/media.ts";
import { useTouchCss } from "../overlay/touch-size.ts";
import { ComboboxState, LocalCombobox } from "../../basic/overlay/combobox-state.ts";
import { FieldIconButton, useFieldCss } from "./field-box.ts";
import { OptionRow } from "./option-row.ts";
import { SearchController, type SearchWidth } from "./search-controller.ts";
import { TextInput } from "./text-input.ts";

export interface SearchBarProps extends WithModifier {
  value: string;
  onValueChange: (value: string) => void;
  /** Enter, or the search key of a phone, with the text as it was typed. */
  onSearch: (query: string) => void;
  /** Whether the content below the field shows. */
  expanded: boolean;
  onExpandedChange: (expanded: boolean) => void;
  /** Name of the field, and its placeholder unless there is another one. */
  label: string;
  placeholder?: string;
  /** Names of the buttons that empty the field, and that leave the full screen on phones. */
  clearLabel: string;
  closeLabel: string;
  maxLength?: number;
  /** From this width on it stays inline, with the content floating below it. Narrower screens give it the whole screen. */
  inlineFrom?: SearchWidth;
  /** Width of the floating content, when it should be wider than the field. */
  panelWidth?: Size;
  /** On narrow screens, only a button until someone presses it. For headers without room. */
  collapsedToIcon?: boolean;
  /** The back button of a phone leaves the search instead of the page. */
  closeOnBack?: boolean;
}

const LENS = ["M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14", "M16 16l4.5 4.5"];
const CLOSE = ["M6 6l12 12", "M18 6L6 18"];
const BACK = ["M19 12H5", "M12 19l-7-7 7-7"];

/** What browsers say about popovers is overruled, because this one is also a normal part of the page. */
const inline = Modifier.margin(0).padding(0).css({
  position: "relative", inset: "auto", border: "0", overflow: "visible", background: "none", color: "inherit",
  width: "100%", height: "auto", display: "block",
});
const covering = inline.css({
  position: "fixed", inset: "0", height: "100dvh", background: Colors.surface, color: Colors.onSurface, display: "flex", "flex-direction": "column", "z-index": "70",
});
const backToInline = { position: "relative", inset: "auto", height: "auto", background: "none", color: "inherit", display: "block" };

const bar = Modifier.css({ display: "flex", "align-items": "center", "flex-shrink": "0" }).fillMaxWidth().heightIn({ min: 44 })
  .borderRadius(Shapes.full).background(Colors.surfaceVariant).color(Colors.onSurface);
const coveringBar = bar.heightIn({ min: 56 }).borderRadius(0).background("none").css({ "border-bottom": `1px solid ${Colors.outline}` });
const backToBar = { "min-height": "44px", "border-radius": Shapes.full, background: Colors.surfaceVariant, "border-bottom": "0" };

const text = Modifier.css({ flex: "1 1 0", "min-width": "0", border: "0", background: "none", "border-radius": "inherit", "align-self": "stretch" })
  .padding({ top: 8, right: 8, bottom: 8, left: 0 });
const lens = Modifier.css({ display: "grid", "place-items": "center", "flex-shrink": "0" }).width(44).color(Colors.muted);
const panel = Modifier.background(Colors.surface).color(Colors.onSurface).padding(8).verticalScroll()
  .css({ flex: "1 1 auto", "min-height": "0", "overscroll-behavior": "contain" });
const floatingPanel = {
  position: "absolute", top: "calc(100% + 6px)", left: "0", right: "0", "max-height": "min(480px, 70dvh)",
  border: `1px solid ${Colors.outline}`, "border-radius": Shapes.medium, "box-shadow": "0 12px 32px rgb(0 0 0 / 0.16)",
};
const hidden = { display: "none" };
/** A list without suggestions, and nothing next to it, is not worth a box. */
const usePanelCss = widgetCss("search-panel", ["[data-k-search-panel]:not(:has(:not([role=listbox]))){display:none}"]);

/**
 * A search field with room for suggestions and recent searches. Fill `content` with a SearchSuggestionList of
 * SearchSuggestion, and anything else, such as a button that clears the history.
 */
export const SearchBar = (p: SearchBarProps, content: Content): void => {
  useTouchCss();
  useFieldCss();
  usePanelCss();
  const { value, expanded, inlineFrom = "sm", collapsedToIcon } = p;
  const listId = rememberId("search");
  const combobox = remember(() => new ComboboxState(listId));
  const latest = rememberUpdatedState(p);
  const search = remember(() => new SearchController(latest));
  const opener = rememberElementRef();
  const expand = () => { if (!expanded) p.onExpandedChange(true); };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (expanded) combobox.move(e.key === "ArrowDown" ? 1 : -1);
      else expand();
    } else if (e.key === "Enter") {
      e.preventDefault();
      const query = value.trim();
      if ((expanded && combobox.choose()) || !query) return;
      search.close();
      p.onSearch(query);
    } else if (e.key === "Escape" && !expanded && value) {
      e.preventDefault();
      p.onValueChange("");
    }
  };

  if (collapsedToIcon) {
    IconButton({
      contentDescription: p.label, onClick: () => search.open(),
      modifier: Modifier.ref(opener).css({ display: expanded ? "none" : "inline-flex" })[inlineFrom]((m) => m.css(hidden)),
    }, () => Icon(LENS));
  }

  const place = expanded ? covering : collapsedToIcon ? inline.css(hidden) : inline;
  Element("search", {
    ref: search.root, attrs: { popover: "manual" },
    modifier: place[inlineFrom]((m) => m.css({ ...backToInline, "z-index": expanded ? "40" : "auto" })).then(p.modifier),
    on: {
      focusout: (e) => {
        const to = e.relatedTarget as Node | null;
        if (expanded && to && !e.currentTarget.contains(to)) p.onExpandedChange(false);
      },
    },
  }, () => {
    Element("div", { modifier: (expanded ? coveringBar : bar)[inlineFrom]((m) => m.css(backToBar)), attrs: { "data-k-field": "" } }, () => {
      if (expanded) {
        FieldIconButton({
          contentDescription: p.closeLabel, modifier: Modifier[inlineFrom]((m) => m.css(hidden)),
          onClick: () => {
            search.close();
            flushSync();
            opener.current?.focus();
          },
        }, () => Icon(BACK));
      }
      Element("span", { modifier: expanded ? lens.css(hidden)[inlineFrom]((m) => m.css({ display: "grid" })) : lens }, () => Icon(LENS, { size: 18 }));
      TextInput({
        tag: "input", inputRef: search.input, modifier: text, value, maxLength: p.maxLength,
        onValueChange: (typed) => {
          combobox.reset();
          p.onValueChange(typed);
          expand();
        },
        attrs: {
          // Not type "search": browsers add a clear button there, and its name is not in the language of the app.
          type: "text", role: "combobox", inputmode: "search", enterkeyhint: "search", autocomplete: "off", placeholder: p.placeholder ?? p.label,
          "aria-label": p.label, "aria-autocomplete": "list", "aria-haspopup": "listbox", "aria-expanded": String(expanded),
          "aria-controls": expanded ? listId : null, "aria-activedescendant": expanded ? combobox.active.value : null,
        },
        on: { focus: expand, click: expand, keydown: onKeyDown },
      });
      if (value) {
        FieldIconButton({
          contentDescription: p.clearLabel, modifier: Modifier.borderRadius(Shapes.full).color(Colors.muted),
          onClick: () => {
            p.onValueChange("");
            search.input.current?.focus();
          },
        }, () => Icon(CLOSE, { size: 18 }));
      }
    });
    if (!expanded) return;
    Element("div", {
      modifier: panel[inlineFrom]((m) => m.css({ ...floatingPanel, ...(p.panelWidth !== undefined && { right: "auto", width: px(p.panelWidth) }) })),
      attrs: { "data-k-search-panel": "" },
      // Pressing the mouse here must not take the focus away from the text.
      on: { mousedown: (e) => { if (!(e.target as HTMLElement).closest("input,textarea,select")) e.preventDefault(); } },
    }, () => CompositionLocalProvider([LocalCombobox.provides(combobox)], content));
  });
  DisposableEffect(expanded, () => {
    combobox.reset();
    return expanded ? search.show() : undefined;
  });
};

/** The options below a search field that the arrow keys walk through. Use one per SearchBar. */
export const SearchSuggestionList = (p: WithModifier & { label: string }, content: Content): void => {
  Element("div", { modifier: p.modifier, attrs: { role: "listbox", id: LocalCombobox.current.listId, "aria-label": p.label } }, content);
};

export interface SearchSuggestionProps extends WithModifier {
  onClick: () => void;
  leadingIcon?: Content;
}
export const SearchSuggestion = (p: SearchSuggestionProps, content: Content): void => {
  const id = rememberId("suggestion");
  const combobox = LocalCombobox.current;
  OptionRow({ id, active: combobox.active.value === id, onClick: p.onClick, modifier: p.modifier }, () => {
    p.leadingIcon?.();
    content();
  });
};
