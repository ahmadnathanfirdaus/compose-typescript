import type { Content } from "../../runtime/composer.ts";
import { DisposableEffect } from "../../runtime/effects.ts";
import { rememberElementRef } from "../../runtime/remember.ts";
import { widgetCss } from "../../style/css-registry.ts";
import { Modifier, px, type ModifierChain, type Size } from "../../style/modifier.ts";
import { Element, type WithModifier } from "../../foundation/element.ts";

/** How it slides. It works in CSS alone, so these are CSS values, such as "200ms" or a value of a theme. Nobody who asked for less motion sees it. */
export interface DrawerMotion {
  /** Without it, the drawer is there at once. */
  duration?: string;
  easing?: string;
}
const motion = ({ duration, easing }: DrawerMotion): ModifierChain =>
  Modifier.css({ ...(duration && { "--k-drawer-time": duration }), ...(easing && { "--k-drawer-ease": easing }) });

const NO_MOTION = "--k-drawer-time:0s;--k-drawer-ease:ease";
const TIME = "var(--k-drawer-time)";
const slide = (name: string) => `${name} ${TIME} var(--k-drawer-ease)`;

const MODAL = "[data-k-drawer=modal]";
const AWAY = "var(--k-away-x,0) var(--k-away-y,0)";
// Leaving the page has to wait for the slide. Browsers without allow-discrete close it at once.
const discrete = `overlay ${TIME} allow-discrete,display ${TIME} allow-discrete`;
const useModalCss = widgetCss("modal-drawer", [
  `${MODAL}{${NO_MOTION};--k-away-x:-100%;margin:0;margin-inline-end:auto;height:100dvh;overflow:visible}[dir=rtl] ${MODAL}{--k-away-x:100%}`,
  `${MODAL}[data-k-side=end]{--k-away-x:100%;margin-inline:auto 0}[dir=rtl] ${MODAL}[data-k-side=end]{--k-away-x:-100%}`,
  `${MODAL}:is([data-k-side=top],[data-k-side=bottom]){--k-away-x:0;--k-away-y:-100%;width:100%;height:fit-content;max-height:100dvh}${MODAL}[data-k-side=bottom]{--k-away-y:100%;margin-block:auto 0}`,
  `${MODAL}::backdrop{background:var(--k-drawer-scrim,none)}`,
  `@media (prefers-reduced-motion:no-preference){${MODAL}{translate:${AWAY};transition:${slide("translate")},${discrete}}` +
    `${MODAL}::backdrop{opacity:0;transition:${slide("opacity")},${discrete}}` +
    `${MODAL}[open]{translate:0 0}${MODAL}[open]::backdrop{opacity:1}` +
    `@starting-style{${MODAL}[open]{translate:${AWAY}}${MODAL}[open]::backdrop{opacity:0}}}`,
]);

export interface BasicModalNavigationDrawerProps extends WithModifier, DrawerMotion {
  open: boolean;
  /** Escape, a press next to it, and following a link inside. */
  onDismissRequest: () => void;
  /** Name for screen readers. */
  label: string;
  /** The edge of the screen it belongs to. "start" and "end" follow the reading direction. */
  side?: "start" | "end" | "top" | "bottom";
  /** Color of the area next to it. It has none by itself. */
  scrim?: string;
}
/**
 * A menu at an edge on top of the page, without a look. `modifier` is for the <dialog>, which needs a width, or a height at the top and
 * the bottom. Unlike in BasicDialog, what is inside stays on the page while it is closed, so its links are in the exported HTML.
 */
export const BasicModalNavigationDrawer = (p: BasicModalNavigationDrawerProps, content: Content): void => {
  const { open, onDismissRequest, side = "start" } = p;
  const ref = rememberElementRef<HTMLDialogElement>();
  useModalCss();
  Element("dialog", {
    ref,
    modifier: Modifier.css(p.scrim ? { "--k-drawer-scrim": p.scrim } : {}).then(motion(p)).then(p.modifier),
    attrs: { "aria-label": p.label, "data-k-drawer": "modal", "data-k-side": side === "start" ? null : side },
    on: {
      cancel: (e) => {
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        onDismissRequest();
      },
      close: (e) => {
        if (open && e.target === e.currentTarget) onDismissRequest();
      },
      click: (e) => {
        const link = (e.target as globalThis.Element).closest?.("a[href]:not([target=_blank])");
        const elsewhere = e.metaKey || e.ctrlKey || e.shiftKey || e.altKey;
        // The backdrop is part of <dialog>, so a click there targets the dialog itself.
        if (e.target === e.currentTarget || (link && !elsewhere)) onDismissRequest();
      },
    },
  }, content);
  DisposableEffect(open, () => {
    if (!open) return;
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  });
};

const useDismissibleCss = widgetCss("dismissible-drawer", [
  `[data-k-drawer=dismissible]{${NO_MOTION}}`,
  // Safari does not move "margin-inline".
  `@media (prefers-reduced-motion:no-preference){[data-k-drawer=dismissible]{transition:${slide("margin")},visibility ${TIME}}}`,
]);
export interface BasicDismissibleNavigationDrawerProps extends WithModifier, DrawerMotion {
  /** Set aria-expanded on the button that changes it. */
  open: boolean;
  /** Name for screen readers. */
  label: string;
  /** It moves out of view by as much. */
  width: Size;
  /** The side of the content that it is on. */
  side?: "start" | "end";
}
/**
 * A menu next to the content that makes it narrower while it is open, without a look. Put both into a Row. One that is always there
 * needs nothing but a <nav> with a label.
 */
export const BasicDismissibleNavigationDrawer = (p: BasicDismissibleNavigationDrawerProps, content: Content): void => {
  const { open, side = "start" } = p;
  const width = px(p.width);
  // Inside of another calc(), one is only brackets.
  const away = `calc(-1 * ${width.replace(/^calc\(/, "(")})`;
  useDismissibleCss();
  Element("nav", {
    // Invisible as well as out of view, so Tab and screen readers do not find a closed menu.
    modifier: Modifier.width(width).css({ "flex-shrink": "0", [`margin-inline-${side}`]: open ? "0" : away, visibility: open ? "visible" : "hidden" })
      .then(motion(p)).semantics(p.label).attr("data-k-drawer", "dismissible").then(p.modifier),
  }, content);
};
