import { Modifier, type ModifierChain } from "../modifier.ts";
import { paintCanvas, type DrawBlock } from "./canvas-surface.ts";

/**
 * Draws between the background and the content. State read while drawing redraws only the canvas:
 *
 *   Modifier.then(drawBehind((s) => s.drawLine(Colors.primary, { x: 0, y: s.size.height }, { x: s.size.width, y: s.size.height }, 2)))
 *
 * Works on containers and text (div, span, p, section, headings), not on buttons, links, and list items: use a Box inside.
 * The drawing is decoration. It is missing from exported HTML, and assistive technology does not see it.
 */
export const drawBehind = (onDraw: DrawBlock): ModifierChain =>
  Modifier.css({ isolation: "isolate" }).attach<DrawBlock>({
    name: "drawBehind", key: onDraw, value: onDraw,
    setup: (el) => {
      const canvas = document.createElement("canvas");
      canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none";
      canvas.setAttribute("aria-hidden", "true");
      // In a shadow root, so the canvas is not one of the children that the framework places and hydrates.
      let root = el.shadowRoot;
      if (!root) {
        try {
          root = el.attachShadow({ mode: "open" });
        } catch {
          throw new Error(`drawBehind() does not work on <${el.localName}>. Put it on a Box inside or around it.`);
        }
        root.append(document.createElement("slot"));
      }
      root.prepend(canvas);
      // The canvas needs an anchor, but absolute and sticky elements already are one.
      const anchored = getComputedStyle(el).position !== "static";
      if (!anchored) el.style.position = "relative";
      const stop = paintCanvas(canvas, onDraw);
      return () => {
        stop();
        canvas.remove();
        if (!anchored) el.style.removeProperty("position");
      };
    },
  });
