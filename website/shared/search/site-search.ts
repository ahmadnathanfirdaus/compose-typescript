import { Column, DisposableEffect, LocalRouter, Modifier, flushSync, key, mutableStateOf, remember, widgetCss } from "compose-typescript";
import { Colors, HighlightedText, SearchBar, SearchSuggestion, SearchSuggestionList, Text } from "compose-typescript/ui";
import { needsScript } from "../article/code-block.ts";
import { Type } from "../theme.ts";
import type { SearchEntry } from "./entries.ts";
import { addressOf } from "../links.ts";
import { LocalSite } from "../site.ts";
import { find, type SearchResult } from "./find.ts";

class SiteSearch {
  readonly query = mutableStateOf("");
  readonly isOpen = mutableStateOf(false);
  readonly status = mutableStateOf<"idle" | "loading" | "ready" | "failed">("idle");
  private entries: SearchEntry[] = [];

  /** The index is about as large as a page, so it is only downloaded by people who search. */
  async open(): Promise<void> {
    this.isOpen.value = true;
    if (this.status.value === "ready" || this.status.value === "loading") return;
    this.status.value = "loading";
    try {
      this.entries = (await import("virtual:search")).default;
      this.status.value = "ready";
    } catch {
      this.status.value = "failed";
    }
  }
  get results(): SearchResult[] {
    return this.status.value === "ready" ? find(this.entries, this.query.value) : [];
  }
}

const isTyping = (target: EventTarget | null): boolean => target instanceof HTMLElement && (target.isContentEditable || target.matches("input,textarea,select"));

/** The ring goes around the whole field. Around the text alone it is cut off by the edges. */
const useSearchCss = widgetCss("site-search", [
  "[data-site-search] input:focus-visible{outline:none}",
  "@media (min-width:48rem){[data-site-search]:has(input:focus-visible)>div:first-child{outline:2px solid var(--ui-colors-onSurface);outline-offset:1px}}",
  // The key that opens it, for those who have a keyboard.
  `@media (min-width:48rem){[data-site-search]:has(input:placeholder-shown):not(:focus-within)>div:first-child::after{content:"/" / "";font:0.8125rem var(--docs-fonts-code);color:var(--ui-colors-muted);border:1px solid var(--ui-colors-outline);border-radius:5px;padding:1px 7px;margin-inline:8px 12px}}`,
]);

export const SearchBox = () => {
  useSearchCss();
  const search = remember(() => new SiteSearch());
  const router = LocalRouter.current;
  const { query, isOpen, status } = search;

  DisposableEffect(search, () => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target) || document.querySelector("dialog[open]")) return;
      e.preventDefault();
      void search.open();
      flushSync();
      document.querySelector<HTMLInputElement>("[data-site-search] input")?.focus();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  });

  const site = LocalSite.current;
  const go = ({ href, isOther }: SearchEntry) => {
    isOpen.value = false;
    query.value = "";
    if (isOther) location.assign(addressOf(href));
    else router.navigate(router.href(href));
  };
  /** Which page a result is on, and which site, when it is not this one. */
  const placeOf = ({ heading, page, isOther }: SearchEntry) =>
    [heading && page, isOther && (site.id === "ui" ? "in the framework" : "in Compose UI")].filter(Boolean).join(", ");
  const results = search.results;

  SearchBar({
    value: query.value, onValueChange: (text) => { query.value = text; }, expanded: isOpen.value,
    onExpandedChange: (open) => { if (open) void search.open(); else isOpen.value = false; },
    onSearch: () => { if (results.length) go(results[0].entry); },
    label: "Search the documentation", placeholder: "Search", clearLabel: "Clear the search", closeLabel: "Close the search",
    collapsedToIcon: true, inlineFrom: "md", closeOnBack: true,
    // The results need more room than the field, so the field grows with them.
    modifier: needsScript.attr("data-site-search", "").md((m) => m.width(isOpen.value ? "30rem" : "17rem")),
  }, () => {
    if (!query.value.trim()) return Hint(site.searchHint);
    if (status.value === "failed") return Hint("The search could not be loaded. Close it and open it again to retry.");
    if (status.value !== "ready") return Hint("Loading the index");
    if (!results.length) return Hint(`Nothing found for "${query.value}". Fewer or shorter words find more.`);
    SearchSuggestionList({ label: "Results" }, () => {
      for (const { entry, excerpt } of results) key(entry.href, () => {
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
