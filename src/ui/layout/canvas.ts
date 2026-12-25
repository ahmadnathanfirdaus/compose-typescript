import { emit } from "../../runtime/composer.ts";
import { paintCanvas, type DrawBlock } from "../../style/modifier/canvas-surface.ts";
import { Modifier } from "../../style/modifier.ts";
import type { WithModifier } from "../element.ts";

export interface CanvasProps extends WithModifier {
  /** What the drawing shows. Leave it out only for decoration. */
  contentDescription?: string;
}
/**
 * A drawing. As in Compose it has no size of its own, so set one: Modifier.fillMaxWidth().height(120).
 * State read in onDraw redraws without recomposition. Exported HTML has an empty canvas of the right size.
 */
export const Canvas = (p: CanvasProps, onDraw: DrawBlock): void => {
  const { contentDescription: label } = p;
  emit("canvas", Modifier
    // Without containment, the resolution of the canvas would change its size on the page, and so the resolution again.
    .css({ display: "block", contain: "size", "flex-shrink": "0" })
    .semantics(label ? { role: "img", label } : { hidden: true })
    .then(p.modifier)
    .attach<DrawBlock>({ name: "canvas", key: onDraw, value: onDraw, setup: (el) => paintCanvas(el as HTMLCanvasElement, onDraw) })
    .toProps());
};
