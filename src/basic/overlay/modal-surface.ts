import type { Content } from "../../runtime/composer.ts";
import { DisposableEffect } from "../../runtime/effects.ts";
import { remember, rememberUpdatedState } from "../../runtime/remember.ts";
import { widgetCss } from "../../style/css-registry.ts";
import { Modifier } from "../../style/modifier.ts";
import { Element } from "../../foundation/element.ts";
import { holds } from "./holds.ts";
import { ModalController, type ModalParts, type ModalProps } from "./modal-controller.ts";
import { rememberWhileOpen } from "./presence.ts";

const useModalCss = widgetCss("modal", ["dialog[data-k-modal]::backdrop{background:none}"]);

const layer = Modifier.position("absolute", { top: 0, right: 0, bottom: 0, left: 0 });
const place = Modifier.position("fixed", { top: 0, right: 0, bottom: 0, left: 0 }).size("100%").margin(0).css({ overflow: "hidden" });
// Dragging the shade must not scroll the page, but zooming in stays possible everywhere.
const shade = layer.css({ background: "none", "touch-action": "pinch-zoom" });
// Lets the pointer through to the shade. The on-screen keyboard of phones covers the page without making it smaller.
const area = layer.css({ display: "grid", "pointer-events": "none", "padding-bottom": "var(--k-keyboard,0px)" });
const reachable = Modifier.css({ "pointer-events": "auto", "overscroll-behavior": "contain" });
// The page around one that floats has to stay usable, also where the <dialog> covers it.
const floating = place.zIndex(60).css({ "pointer-events": "none" });

/** Everything that dialogs and sheets share, without a look. BasicDialog is the public side of it. */
export const ModalSurface = (p: ModalProps, parts: ModalParts, content: Content): void => {
  useModalCss();
  const latest = rememberUpdatedState({ ...p, parts });
  const modal = remember(() => new ModalController(latest));
  const shown = rememberWhileOpen(p.open, { parts, content, modifier: p.modifier });
  const present = modal.presence.isPresent(p.open);
  const { dialog, frame, panel, surface, scrim, floats, aria } = shown.parts;

  Element("dialog", {
    modifier: (floats ? floating : place).then(holds(modal.dialog)).then(dialog),
    attrs: { ...aria, "data-k-modal": "", ...(floats && { tabindex: -1 }) }, on: modal.events,
  }, () => {
    if (!present) return;
    if (!floats) Element("div", { modifier: shade.then(holds(modal.scrim.ref)).then(scrim) });
    Element("div", { modifier: area.then(frame) }, () => {
      Element("div", { modifier: reachable.then(holds(modal.panel.ref)).then(panel) }, () => {
        if (surface) Element("div", { modifier: surface.then(shown.modifier) }, shown.content);
        else shown.content();
      });
    });
  });
  DisposableEffect(p.open, () => (p.open ? modal.show() : undefined));
};
