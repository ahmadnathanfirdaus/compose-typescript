import { Column, Modifier, key, widgetCss } from "compose-typescript";
import { Colors, HighlightedText, SearchBar, SearchSuggestion, SearchSuggestionList, Text } from "compose-typescript/ui";
import { needsScript } from "../article/code-block.ts";
import { placeOf, rememberSiteSearch } from "../search/remember-site-search.ts";
import { Type } from "../theme.ts";

/** The ring goes around the whole field. Around the text alone it is cut off by the edges. */
const useSearchCss = widgetCss("site-search", [
  "[data-site-search] input:focus-visible{outline:none}",
  "@media (min-width:48rem){[data-site-search]:has(input:focus-visible)>div:first-child{outline:2px solid var(--ui-colors-onSurface);outline-offset:1px}}",
  // The results are worth more than the links next to it while there is no room for both.
  "@media (min-width:64rem) and (max-width:75rem){header:has([data-site-search] input[aria-expanded=true])>nav{display:none!important}}",
  // The key that opens it, for those who have a keyboard.
  `@media (min-width:48rem){[data-site-search]:has(input:placeholder-shown):not(:focus-within)>div:first-child::after{content:"/" / "";font:0.8125rem var(--docs-fonts-code);color:var(--ui-colors-muted);border:1px solid var(--ui-colors-outline);border-radius:5px;padding:1px 7px;margin-inline:8px 12px}}`,
]);

/** `example` is for the empty search. */
export const SearchBox = (example: string) => {
  useSearchCss();
  const { search, isOpen, go } = rememberSiteSearch();
  const { query } = search;
  const hint = search.hint(example);

  SearchBar({
    value: query.value, onValueChange: (text) => { query.value = text; }, expanded: isOpen.value,
    onExpandedChange: (open) => { if (open) void search.open(); else isOpen.value = false; },
    onSearch: () => { const [first] = search.results; if (first) go(first.entry); },
    label: "Search the documentation", placeholder: "Search", clearLabel: "Clear the search", closeLabel: "Close the search",
    collapsedToIcon: true, inlineFrom: "md", closeOnBack: true,
    // The results need more room than the field, so the field grows with them, as far as the links next to it allow.
    modifier: needsScript.attr("data-site-search", "").md((m) => m.width(isOpen.value ? "30rem" : "17rem").css({ "max-width": "100%" })),
  }, () => {
    if (hint) return Hint(hint);
    SearchSuggestionList({ label: "Results" }, () => {
      for (const { entry, excerpt } of search.results) key(entry.href, () => {
        SearchSuggestion({ onClick: () => go(entry) }, () => {
          Column({ as: "span", modifier: Modifier.weight(1) }, () => {
            HighlightedText(entry.heading || entry.page, { query: query.value, style: Type.ui, fontWeight: 500 });
            if (placeOf(entry)) Text(placeOf(entry), { style: Type.small, color: Colors.muted });
            if (excerpt) HighlightedText(excerpt, { query: query.value, style: Type.small, color: Colors.muted, maxLines: 2 });
          });
        });
      });
    });
  });
};

const Hint = (text: string) => Text(text, { as: "p", style: Type.ui, color: Colors.muted, modifier: Modifier.padding(12).attr("role", "status") });
