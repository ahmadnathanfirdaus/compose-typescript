import type { Content } from "../../runtime/composer.ts";
import { DisposableEffect } from "../../runtime/effects.ts";
import { rememberElementRef } from "../../runtime/remember.ts";
import { widgetCss } from "../../style/css-registry.ts";
import { Modifier, px } from "../../style/modifier.ts";
import { Colors, Motion } from "../../style/theme.ts";
import { contentColorFor } from "../content/content-color.ts";
import { Element } from "../element.ts";
import type { DismissibleNavigationDrawerProps } from "./navigation-drawer.ts";

const MODAL = "[data-k-drawer=modal]";
// Leaving the page has to wait for the slide. Browsers without allow-discrete close it at once.
const slide = (name: string) => `${name} ${Motion.medium} ${Motion.standard}`;
const discrete = `overlay ${Motion.medium} allow-discrete,display ${Motion.medium} allow-discrete`;
const useModalCss = widgetCss("modal-drawer", [
  `${MODAL}{--k-away:-100%;margin:0;margin-inline-end:auto;height:100dvh}[dir=rtl] ${MODAL}{--k-away:100%}`,
  `${MODAL}::backdrop{background:var(--k-scrim)}`,
  `@media (prefers-reduced-motion:no-preference){${MODAL}{translate:var(--k-away) 0;transition:${slide("translate")},${discrete}}` +
    `${MODAL}::backdrop{opacity:0;transition:${slide("opacity")},${discrete}}` +
    `${MODAL}[open]{translate:0 0}${MODAL}[open]::backdrop{opacity:1}` +
    `@starting-style{${MODAL}[open]{translate:var(--k-away) 0}${MODAL}[open]::backdrop{opacity:0}}}`,
]);

export interface ModalNavigationDrawerProps extends DismissibleNavigationDrawerProps {
  onDismissRequest: () => void;
}
/**
 * A menu on top of the page, for phones. Escape, a click next to it, and following a link close it.
 * Its links are in the exported HTML too.
 */
export const ModalNavigationDrawer = (p: ModalNavigationDrawerProps, content: Content): void => {
  const { open, onDismissRequest, label, width = "min(320px, 86vw)" } = p;
  const color = p.color ?? Colors.surface;
  const ref = rememberElementRef<HTMLDialogElement>();
  useModalCss();
  Element("dialog", {
    ref,
    modifier: Modifier.width(px(width)),
    attrs: { "aria-label": label, "data-k-drawer": "modal" },
    on: {
      cancel: (e) => {
        e.preventDefault();
        onDismissRequest();
      },
      close: () => {
        if (open) onDismissRequest();
      },
      click: (e) => {
        const link = (e.target as Element).closest?.("a[href]:not([target=_blank])");
        const elsewhere = e.metaKey || e.ctrlKey || e.shiftKey || e.altKey;
        // The backdrop is part of <dialog>, so a click there targets the dialog itself.
        if (e.target === e.currentTarget || (link && !elsewhere)) onDismissRequest();
      },
    },
  }, () => {
    Element("nav", {
      modifier: Modifier.fillMaxSize().css({ display: "flex", "flex-direction": "column", gap: "4px", "overflow-y": "auto" })
        .padding({ horizontal: 12, top: "max(12px, env(safe-area-inset-top))", bottom: "max(12px, env(safe-area-inset-bottom))" })
        .background(color).color(p.contentColor ?? contentColorFor(color) ?? "inherit").semantics(label).then(p.modifier),
    }, content);
  });
  DisposableEffect(open, () => {
    if (!open) return;
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  });
};
