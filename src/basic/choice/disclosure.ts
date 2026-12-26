import type { ElementAnimationSpec } from "../../animation/element-spec.ts";
import type { Content } from "../../runtime/composer.ts";
import { CompositionLocalProvider, compositionLocalOf } from "../../runtime/composition-local.ts";
import { remember, rememberId, rememberUpdatedState } from "../../runtime/remember.ts";
import { mutableStateOf } from "../../runtime/state.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { Element, type WithModifier } from "../../foundation/element.ts";
import { DisclosureMotion } from "./disclosure-motion.ts";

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
  /** How it opens and closes, tween(200) by default. null switches the animation off. */
  animationSpec?: ElementAnimationSpec | null;
}
/**
 * Something that opens and closes, as <details>: it works before JavaScript is there, and searching on the page finds
 * what is inside. For a button that opens something elsewhere, use BasicButton with semantics({ expanded }).
 */
export const BasicDisclosure = (p: BasicDisclosureProps, content: Content): void => {
  const { enabled = true } = p;
  const own = remember(() => mutableStateOf(p.initiallyExpanded ?? false));
  const isExpanded = p.expanded ?? own.value;
  const latest = rememberUpdatedState({
    isExpanded, animationSpec: p.animationSpec,
    onChange: (expanded: boolean) => {
      own.value = expanded;
      p.onExpandedChange?.(expanded);
    },
  });
  const motion = remember(() => new DisclosureMotion(() => latest.value));
  Element("details", {
    modifier: Modifier.attach({ name: "disclosure", value: null, setup: motion.attach }).then(p.modifier),
    // Undefined instead of false leaves such a part open that someone opened before the page came to life.
    attrs: { name: p.group ?? LocalGroup.current, open: isExpanded || undefined },
  }, () => {
    Element("summary", {
      modifier: enabled ? p.headerModifier
        : Modifier.attr("aria-disabled", "true").on("click", (e: Event) => e.preventDefault()).then(p.headerModifier),
    }, () => p.header({ isExpanded, isEnabled: enabled }));
    Element("div", { modifier: BODY }, content);
  });
};
/** Margins of the content stay inside, or it would change its height once it is no longer cut off. */
const BODY = Modifier.css({ display: "flow-root" }).attr("data-k-disclosure", "");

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
    // Not `opened.name`, which those browsers do not have.
    const name = opened.getAttribute("name");
    if (!opened.open || !name) return;
    for (const other of accordion.querySelectorAll<HTMLDetailsElement>("details[open]")) {
      if (other !== opened && other.getAttribute("name") === name) other.open = false;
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
