import {
  flushSync, CompositionLocalProvider, DisposableEffect, remember, rememberElementRef, rememberId, rememberUpdatedState, widgetCss,
  Modifier, px, Element, Icon, type Content, type Size, type WithModifier,
} from "../../framework.ts";
import { ComboboxState, LocalCombobox, TextInput } from "../../building-blocks/index.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { floating } from "../look/relief.ts";
import { useMotionCss } from "../theme/motion-css.ts";
import { Colors } from "../theme/theme.ts";
import { IconButton } from "../button/button.ts";
import { FieldIconButton } from "./field-box.ts";
import { useFieldCss, stillWell, wellLook, type FieldVariant } from "./field-look.ts";
import { OptionRow } from "./option-row.ts";
import { SearchController, type SearchWidth } from "./search-controller.ts";

/** `field` is the box with the text, and `panel` what opens below it. `shape`, `textStyle`, and `contentPadding` go to the field. */
export interface SearchBarLook extends Look<"container" | "content" | "border" | "icon", "field" | "input" | "icon" | "panel"> {}
/** `active` is behind the one that the arrow keys are on. */
export interface SearchSuggestionLook extends Look<"content" | "active"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { searchBar: SearchBarLook; searchSuggestion: SearchSuggestionLook }
}

export interface SearchBarProps extends WithModifier, SearchBarLook {
  value: string;
  onValueChange: (value: string) => void;
  /** Enter, or the search key of a phone, with the text as it was typed. */
  onSearch: (query: string) => void;
  /** Whether the content below the field shows. Turning it on also puts the focus into the field, e.g. for Ctrl+K. */
  expanded: boolean;
  onExpandedChange: (expanded: boolean) => void;
  /** Name of the field, and its placeholder unless there is another one. */
  label: string;
  placeholder?: string;
  /** Names of the buttons that empty the field, and that leave the full screen on phones. */
  clearLabel: string;
  closeLabel: string;
  maxLength?: number;
  /** "filled" is the quieter one, for headers and toolbars. "outlined" looks like the fields of a form. */
  variant?: FieldVariant;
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

/** On narrow screens the field becomes a bar at the top, with a line below. */
const coveringBar = Modifier.css({
  "min-height": "56px", "border-radius": "0", border: "0 solid transparent", "background-color": "transparent", "box-shadow": `inset 0 -1px 0 ${Colors.outline}`,
}).padding({ horizontal: 12 });
/** Everything in it is laid out the same in both places. */
const inBar = Modifier.css({ display: "flex", "align-items": "center", "flex-shrink": "0", gap: "8px", cursor: "text" });

const text = Modifier.css({ flex: "1 1 0", "min-width": "0", border: "0", "background-color": "transparent", "border-radius": "inherit", "align-self": "stretch" }).padding({ vertical: 4, horizontal: 0 });
const lens = Modifier.css({ display: "grid", "place-items": "center", "flex-shrink": "0" });
const panel = Modifier.background(Colors.surface).color(Colors.onSurface).padding(8).verticalScroll()
  .css({ flex: "1 1 auto", "min-height": "0", "overscroll-behavior": "contain" });
const floatingPanel = floating().css({ position: "absolute", top: "calc(100% + 8px)", left: "0", right: "0", "max-height": "min(480px, 70dvh)" });
const hidden = { display: "none" };
/** A list without suggestions, and nothing next to it, is not worth a box. */
const usePanelCss = widgetCss("search-panel", ["[data-k-search-panel]:not(:has(:not([role=listbox]))){display:none}"]);

/**
 * A search field with room for suggestions and recent searches. Fill `content` with a SearchSuggestionList of
 * SearchSuggestion, and anything else, such as a button that clears the history.
 */
export const SearchBar = (props: SearchBarProps, content: Content): void => {
  const p = { ...props, ...lookFor("searchBar", props) };
  const { colors = {}, parts = {} } = p;
  useFieldCss();
  usePanelCss();
  useMotionCss();
  const { value, expanded, inlineFrom = "sm", collapsedToIcon, variant = "filled" } = p;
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

  const iconColor = colors.icon ?? (colors.container || colors.content ? "inherit" : Colors.muted);
  if (collapsedToIcon) {
    IconButton({
      contentDescription: p.label, onClick: () => search.open(),
      modifier: Modifier.ref(opener).css({ display: expanded ? "none" : "inline-flex" })[inlineFrom]((m) => m.css(hidden)),
    }, () => Icon(LENS));
  }

  const place = expanded ? covering : collapsedToIcon ? inline.css(hidden) : inline;
  // The look of the field counts from `inlineFrom` on, also while it covers a narrower screen.
  const field = expanded ? inBar.then(coveringBar).css(colors.content ? { color: colors.content } : {})[inlineFrom]((m) => m.then(stillWell(variant, {}, p)))
    : wellLook(variant, {}, p).then(inBar);
  Element("search", {
    ref: search.root, attrs: { popover: "manual" },
    modifier: place[inlineFrom]((m) => m.css({ ...backToInline, "z-index": expanded ? "40" : "auto" })).overrideWith(p.modifier),
    on: {
      focusout: (e) => {
        const to = e.relatedTarget as Node | null;
        if (expanded && to && !e.currentTarget.contains(to)) p.onExpandedChange(false);
      },
    },
  }, () => {
    Element("div", { modifier: field.overrideWith(parts.field), attrs: { "data-k-field": "" } }, () => {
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
      const sign = lens.color(iconColor);
      Element("span", { modifier: (expanded ? sign.css(hidden)[inlineFrom]((m) => m.css({ display: "grid" })) : sign).overrideWith(parts.icon) }, () => Icon(LENS, { size: 18 }));
      TextInput({
        tag: "input", inputRef: search.input, modifier: text.overrideWith(parts.input), value, maxLength: p.maxLength,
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
          contentDescription: p.clearLabel, colors: { content: iconColor },
          onClick: () => {
            p.onValueChange("");
            search.input.current?.focus();
          },
        }, () => Icon(CLOSE, { size: 18 }));
      }
    });
    if (!expanded) return;
    Element("div", {
      modifier: panel[inlineFrom]((m) => m.then(floatingPanel).css(p.panelWidth === undefined ? {} : { right: "auto", width: px(p.panelWidth) })).overrideWith(parts.panel),
      attrs: { "data-k-search-panel": "", "data-k-motion": "enter" },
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

export interface SearchSuggestionProps extends WithModifier, SearchSuggestionLook {
  onClick: () => void;
  leadingIcon?: Content;
}
/** One row of the suggestions. */
export const SearchSuggestion = (props: SearchSuggestionProps, content: Content): void => {
  const p = { ...props, ...lookFor("searchSuggestion", props) };
  const { content: color, active: activeColor } = p.colors ?? {};
  const id = rememberId("suggestion");
  const combobox = LocalCombobox.current;
  const look = lookModifier(p);
  OptionRow({ id, active: combobox.active.value === id, activeColor, onClick: p.onClick, modifier: (color ? look.color(color) : look).then(p.modifier) }, () => {
    p.leadingIcon?.();
    content();
  });
};
