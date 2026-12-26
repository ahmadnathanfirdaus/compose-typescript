import { flushSync, type Content } from "../../runtime/composer.ts";
import { CompositionLocalProvider, compositionLocalOf } from "../../runtime/composition-local.ts";
import { remember, rememberId, rememberUpdatedState } from "../../runtime/remember.ts";
import { mutableStateOf } from "../../runtime/state.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { Element, type WithModifier } from "../../foundation/element.ts";

/** Parts with the same name open one at a time. */
const LocalGroup = compositionLocalOf<string | undefined>(() => undefined);

export interface DisclosureState {
  isExpanded: boolean;
  isEnabled: boolean;
}
export interface BasicDisclosureProps extends WithModifier {
  /** What is always there, and opens the rest. */
  header: (state: DisclosureState) => void;
  headerModifier?: ModifierChain;
  /** Leave it out, and the browser keeps track of it. */
  expanded?: boolean;
  /** Also when the browser opens it by itself, to show something that was searched for on the page. */
  onExpandedChange?: (expanded: boolean) => void;
  initiallyExpanded?: boolean;
  /** Parts in the same group open one at a time. BasicAccordion() gives one to those inside. */
  group?: string;
  enabled?: boolean;
}
/**
 * Something that opens and closes, as <details>: it works before JavaScript is there, and searching on the page finds
 * what is inside. For a button that opens something elsewhere, use BasicButton with semantics({ expanded }).
 */
export const BasicDisclosure = (p: BasicDisclosureProps, content: Content): void => {
  const { enabled = true } = p;
  const own = remember(() => mutableStateOf(p.initiallyExpanded ?? false));
  const isExpanded = p.expanded ?? own.value;
  const latest = rememberUpdatedState({ isExpanded, onExpandedChange: p.onExpandedChange });
  const follow = (details: HTMLDetailsElement) => {
    if (details.open === latest.value.isExpanded) return;
    own.value = details.open;
    latest.value.onExpandedChange?.(details.open);
    flushSync();
    // The app may have kept it as it was.
    if (details.open !== latest.value.isExpanded) details.open = latest.value.isExpanded;
  };
  Element("details", {
    // Someone may have opened it before the page came to life.
    modifier: Modifier.attach({ name: "disclosure", value: null, setup: (el) => follow(el as HTMLDetailsElement) }).then(p.modifier),
    // Undefined instead of false leaves such a part open until then.
    attrs: { name: p.group ?? LocalGroup.current, open: isExpanded || undefined },
    on: { toggle: (e) => follow(e.currentTarget) },
  }, () => {
    Element("summary", {
      modifier: enabled ? p.headerModifier
        : Modifier.attr("aria-disabled", "true").on("click", (e: Event) => e.preventDefault()).then(p.headerModifier),
    }, () => p.header({ isExpanded, isEnabled: enabled }));
    content();
  });
};

const headersOf = (accordion: HTMLElement) =>
  [...accordion.querySelectorAll<HTMLElement>("summary")].filter((x) => x.closest("[data-k-accordion]") === accordion);

const onKeyDown = (e: KeyboardEvent) => {
  if (e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
  const headers = headersOf(e.currentTarget as HTMLElement);
  const from = headers.indexOf(e.target as HTMLElement);
  if (from < 0) return;
  const next = { ArrowDown: headers[(from + 1) % headers.length], ArrowUp: headers.at(from - 1), Home: headers[0], End: headers.at(-1) }[e.key];
  if (!next) return;
  e.preventDefault();
  next.focus();
};

/** For browsers that do not know <details name>. In the others the rest is closed already. */
const closeOthers = (accordion: HTMLElement) => {
  const controller = new AbortController();
  accordion.addEventListener("toggle", (e) => {
    const opened = e.target as HTMLDetailsElement;
    if (!opened.open || !opened.name) return;
    for (const other of accordion.querySelectorAll<HTMLDetailsElement>("details[open]")) {
      if (other !== opened && other.getAttribute("name") === opened.getAttribute("name")) other.open = false;
    }
  }, { capture: true, signal: controller.signal });
  return () => controller.abort();
};

export interface BasicAccordionProps extends WithModifier {
  /** Let several be open at the same time. */
  allowMultiple?: boolean;
}
/** BasicDisclosure()s below each other. Opening one closes the others, and the arrow keys move between the headers. */
export const BasicAccordion = (p: BasicAccordionProps, content: Content): void => {
  const group = rememberId("accordion");
  Element("div", {
    modifier: Modifier.attr("data-k-accordion", "").on("keydown", onKeyDown)
      .attach({ name: "accordion", value: null, setup: closeOthers }).then(p.modifier),
  }, () => CompositionLocalProvider([LocalGroup.provides(p.allowMultiple ? undefined : group)], content));
};
