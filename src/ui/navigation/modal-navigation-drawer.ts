import { DisposableEffect, rememberElementRef, widgetCss, Modifier, px, Element, type Content } from "../../framework.ts";
import { lookFor, type Look } from "../look/customize.ts";
import { roundOnFreeSide } from "../overlay/free-side.ts";
import { floatingLook, type FloatingColors } from "../overlay/popup-surface.ts";
import { Motion, Shapes, Spacing } from "../theme/theme.ts";
import type { DismissibleNavigationDrawerProps } from "./navigation-drawer.ts";

/** `shape` is for the corners in the page; the others are at the edge of the screen. */
export interface ModalNavigationDrawerLook extends Look<FloatingColors | "scrim"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { modalNavigationDrawer: ModalNavigationDrawerLook }
}

const MODAL = "[data-k-drawer=modal]";
// Leaving the page has to wait for the slide. Browsers without allow-discrete close it at once.
const slide = (name: string) => `${name} ${Motion.medium} ${Motion.standard}`;
const discrete = `overlay ${Motion.medium} allow-discrete,display ${Motion.medium} allow-discrete`;
const useModalCss = widgetCss("modal-drawer", [
  `${MODAL}{--k-away:-100%;margin:0;margin-inline-end:auto;height:100dvh;overflow:visible}[dir=rtl] ${MODAL}{--k-away:100%}`,
  `${MODAL}::backdrop{background:var(--k-drawer-scrim,var(--ui-colors-scrim))}`,
  `@media (prefers-reduced-motion:no-preference){${MODAL}{translate:var(--k-away) 0;transition:${slide("translate")},${discrete}}` +
    `${MODAL}::backdrop{opacity:0;transition:${slide("opacity")},${discrete}}` +
    `${MODAL}[open]{translate:0 0}${MODAL}[open]::backdrop{opacity:1}` +
    `@starting-style{${MODAL}[open]{translate:var(--k-away) 0}${MODAL}[open]::backdrop{opacity:0}}}`,
]);

export interface ModalNavigationDrawerProps extends Omit<DismissibleNavigationDrawerProps, "colors" | "parts">, ModalNavigationDrawerLook {
  onDismissRequest: () => void;
}
/**
 * A menu on top of the page, for phones. Escape, a click next to it, and following a link close it.
 * Its links are in the exported HTML too.
 */
export const ModalNavigationDrawer = (props: ModalNavigationDrawerProps, content: Content): void => {
  const p = { ...props, ...lookFor("modalNavigationDrawer", props) };
  const { open, onDismissRequest, label, width = "min(320px, 86vw)" } = p;
  const { colors = {}, color, contentColor } = p;
  const own = { ...colors, ...(color && { container: color }), ...(contentColor && { content: contentColor }) };
  const ref = rememberElementRef<HTMLDialogElement>();
  useModalCss();
  Element("dialog", {
    ref,
    modifier: Modifier.width(px(width)).css(colors.scrim ? { "--k-drawer-scrim": colors.scrim } : {}),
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
      modifier: floatingLook({ ...p, colors: own, shape: undefined, contentPadding: undefined }).then(roundOnFreeSide("end", p.shape ?? Shapes.extraLarge))
        .fillMaxSize().css({ display: "flex", "flex-direction": "column", gap: "4px", "overflow-y": "auto" })
        .padding(p.contentPadding ?? { horizontal: Spacing.medium, top: "max(12px, env(safe-area-inset-top))", bottom: "max(12px, env(safe-area-inset-bottom))" })
        .semantics(label).overrideWith(p.modifier),
    }, content);
  });
  DisposableEffect(open, () => {
    if (!open) return;
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  });
};
