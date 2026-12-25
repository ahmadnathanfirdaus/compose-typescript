/** Something that lies on top of the page: a dialog, a menu, a tooltip. */
export interface Layer {
  contains(target: Node): boolean;
}

/** What is open now, the top one last. Only effects touch this, so HTML export never does. */
const layers: Layer[] = [];

export const pushLayer = (layer: Layer): (() => void) => {
  layers.push(layer);
  return () => {
    const at = layers.indexOf(layer);
    if (at >= 0) layers.splice(at, 1);
  };
};

/** Escape is for the top one only. */
export const isTopLayer = (layer: Layer): boolean => layers.at(-1) === layer;

/** true when the target belongs to something that was opened from here, or later. */
export const isInLayerAbove = (layer: Layer, target: Node): boolean =>
  layers.slice(layers.indexOf(layer) + 1).some((above) => above.contains(target));
