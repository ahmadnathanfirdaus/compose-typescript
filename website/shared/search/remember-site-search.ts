import { DisposableEffect, LocalRouter, flushSync, mutableStateOf, remember, type MutableState } from "compose-typescript";
import { addressOf } from "../links.ts";
import type { SiteId } from "../site.ts";
import type { SearchEntry } from "./entries.ts";
import { find, type SearchResult } from "./find.ts";

const PLACES: Record<SiteId, string> = { framework: "in the framework", ui: "in Compose UI", material: "in Compose Material" };
/** Which page a result is on, and which site, when it is not this one. */
export const placeOf = ({ heading, page, site }: SearchEntry): string => [heading && page, site && PLACES[site]].filter(Boolean).join(", ");

/** The search without a look. Each design system draws it with its own components. */
export class SiteSearch {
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
  /** What to say in place of results. null when there are some. */
  hint(example: string): string | null {
    if (!this.query.value.trim()) return example;
    if (this.status.value === "failed") return "The search could not be loaded. Close it and open it again to retry.";
    if (this.status.value !== "ready") return "Loading the index";
    return this.results.length ? null : `Nothing found for "${this.query.value}". Fewer or shorter words find more.`;
  }
}

const isTyping = (target: EventTarget | null): boolean => target instanceof HTMLElement && (target.isContentEditable || target.matches("input,textarea,select"));

/** The search of a page, which the key "/" opens too. `go` opens a result. */
export const rememberSiteSearch = (): { search: SiteSearch; isOpen: MutableState<boolean>; go: (entry: SearchEntry) => void } => {
  const search = remember(() => new SiteSearch());
  const router = LocalRouter.current;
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
  const go = ({ href, site }: SearchEntry) => {
    search.isOpen.value = false;
    search.query.value = "";
    if (site) location.assign(addressOf(href));
    else router.navigate(router.href(href));
  };
  return { search, isOpen: search.isOpen, go };
};
