import type { Attachment } from "../../host/types.ts";
import { runLive } from "./live.ts";
import { px, type Size } from "./units.ts";

export interface GraphicsLayer {
  translationX?: Size;
  translationY?: Size;
  scaleX?: number;
  scaleY?: number;
  /** Degrees. */
  rotationX?: number;
  rotationY?: number;
  rotationZ?: number;
  alpha?: number;
  /** Any CSS transform-origin, e.g. "top left". */
  transformOrigin?: string;
  /** Distance of the viewer in px, for rotationX and rotationY. */
  cameraDistance?: number;
  blur?: Size;
}

const transformOf = (l: GraphicsLayer): string => {
  const parts: string[] = [];
  if (l.rotationX || l.rotationY) parts.push(`perspective(${l.cameraDistance ?? 800}px)`);
  if (l.translationX || l.translationY) parts.push(`translate(${px(l.translationX ?? 0)},${px(l.translationY ?? 0)})`);
  if (l.rotationX) parts.push(`rotateX(${l.rotationX}deg)`);
  if (l.rotationY) parts.push(`rotateY(${l.rotationY}deg)`);
  if (l.rotationZ) parts.push(`rotate(${l.rotationZ}deg)`);
  if ((l.scaleX ?? 1) !== 1 || (l.scaleY ?? 1) !== 1) parts.push(`scale(${l.scaleX ?? 1},${l.scaleY ?? 1})`);
  // At rest there must be no transform: even an empty one changes how fixed children are placed.
  return parts.join(" ") || "none";
};

export const layerStyle = (l: GraphicsLayer): Record<string, string> => ({
  transform: transformOf(l),
  ...(l.alpha !== undefined && { opacity: String(l.alpha) }),
  ...(l.transformOrigin && { "transform-origin": l.transformOrigin }),
  ...(l.blur !== undefined && { filter: l.blur ? `blur(${px(l.blur)})` : "none" }),
});

export const layerAttachment = (layer: () => GraphicsLayer): Attachment<() => GraphicsLayer> => ({
  name: "graphicsLayer",
  // A new function may read other state, so it is observed again.
  key: layer,
  value: layer,
  setup: ({ style }) => {
    const written = new Map<string, string>();
    const live = runLive(() => {
      const next = layerStyle(layer());
      for (const p of written.keys()) {
        if (p in next) continue;
        style.removeProperty(p);
        written.delete(p);
      }
      for (const p in next) {
        style.setProperty(p, next[p]);
        written.set(p, style.getPropertyValue(p));
      }
    });
    return () => {
      live.stop();
      // Keep what another modifier has written in the meantime.
      for (const [p, v] of written) if (style.getPropertyValue(p) === v) style.removeProperty(p);
    };
  },
});
