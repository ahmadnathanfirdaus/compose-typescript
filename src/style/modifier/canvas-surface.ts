import { MODE_ATTRIBUTE } from "../theme/modes.ts";
import type { LayoutSize } from "./bounds.ts";
import { runLive } from "./live.ts";
import type { PointerOffset } from "./pointer-input.ts";

/** What onDraw works with. Units are CSS px; sharp screens are taken care of. */
export class DrawScope {
  constructor(readonly context: CanvasRenderingContext2D, readonly size: LayoutSize) {}

  get center(): PointerOffset {
    return { x: this.size.width / 2, y: this.size.height / 2 };
  }

  /** Canvas does not know CSS variables. This turns Colors.primary, or any CSS color, into one it understands. */
  color(css: string): string {
    const { canvas } = this.context;
    canvas.style.color = css;
    return getComputedStyle(canvas).color;
  }

  drawRect(color: string, { x = 0, y = 0, width = this.size.width - x, height = this.size.height - y, cornerRadius = 0, strokeWidth }: {
    x?: number; y?: number; width?: number; height?: number; cornerRadius?: number; strokeWidth?: number;
  } = {}): void {
    const path = new Path2D();
    path.roundRect(x, y, width, height, cornerRadius);
    this.drawPath(path, color, strokeWidth);
  }
  drawCircle(color: string, { center = this.center, radius = Math.min(this.size.width, this.size.height) / 2, strokeWidth }: {
    center?: PointerOffset; radius?: number; strokeWidth?: number;
  } = {}): void {
    const path = new Path2D();
    path.arc(center.x, center.y, radius, 0, Math.PI * 2);
    this.drawPath(path, color, strokeWidth);
  }
  drawLine(color: string, start: PointerOffset, end: PointerOffset, strokeWidth = 1): void {
    const path = new Path2D();
    path.moveTo(start.x, start.y);
    path.lineTo(end.x, end.y);
    this.drawPath(path, color, strokeWidth);
  }
  /** Filled, or an outline when strokeWidth is given. */
  drawPath(path: Path2D, color: string, strokeWidth?: number): void {
    const c = this.context;
    if (strokeWidth === undefined) {
      c.fillStyle = this.color(color);
      c.fill(path);
    } else {
      c.strokeStyle = this.color(color);
      c.lineWidth = strokeWidth;
      c.stroke(path);
    }
  }
}

export type DrawBlock = (scope: DrawScope) => void;

/** Draws on the canvas, and again when its size, the screen density, the color mode, or state that was read changes. */
export const paintCanvas = (canvas: HTMLCanvasElement, draw: DrawBlock): (() => void) => {
  const context = canvas.getContext("2d");
  if (!context) return () => {};
  const live = runLive(() => {
    const size = { width: canvas.clientWidth, height: canvas.clientHeight };
    const density = window.devicePixelRatio || 1;
    const [w, h] = [Math.round(size.width * density), Math.round(size.height * density)];
    // Setting the size clears the canvas, also when it stays the same.
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    context.setTransform(density, 0, 0, density, 0, 0);
    context.clearRect(0, 0, size.width, size.height);
    if (!w || !h) return;
    context.save();
    draw(new DrawScope(context, size));
    context.restore();
  });

  const resize = new ResizeObserver(live.refresh);
  resize.observe(canvas);
  const theme = new MutationObserver(live.refresh);
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  // A part of the page can have its own colors. Behind the content, the canvas is in a shadow root.
  const root = canvas.getRootNode();
  let scope = (root instanceof ShadowRoot ? root.host : canvas).closest("[data-k-through]");
  for (; scope; scope = scope.parentElement?.closest("[data-k-through]") ?? null) {
    theme.observe(scope, { attributes: true, attributeFilter: ["style", "class", MODE_ATTRIBUTE] });
  }
  const controller = new AbortController();
  const { signal } = controller;
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", live.refresh, { signal });
  // Zooming, or moving the window to another screen, can change the density and nothing else.
  window.addEventListener("resize", live.refresh, { signal });
  return () => {
    live.stop();
    resize.disconnect();
    theme.disconnect();
    controller.abort();
  };
};
