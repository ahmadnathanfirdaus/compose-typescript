/** Something that lies on top of the page: a dialog, a menu, a tooltip. */
export interface Layer {
  contains(target: Node): boolean;
}
interface OpenLayer {
  layer: Layer;
  closesOnPress: boolean;
}

/** What is open now, the top one last. Only effects touch this, so HTML export never does. */
const layers: OpenLayer[] = [];
const above = (layer: Layer): OpenLayer[] => layers.slice(layers.findIndex((l) => l.layer === layer) + 1);

/** `closesOnPress` is for layers that a press next to them closes. */
export const pushLayer = (layer: Layer, closesOnPress = false): (() => void) => {
  const entry = { layer, closesOnPress };
  layers.push(entry);
  return () => {
    const at = layers.indexOf(entry);
    if (at >= 0) layers.splice(at, 1);
  };
};

/** Escape is for the top one only. */
export const isTopLayer = (layer: Layer): boolean => layers.at(-1)?.layer === layer;

/** true when the target belongs to something that was opened from here, or later. */
export const isInLayerAbove = (layer: Layer, target: Node): boolean => above(layer).some((l) => l.layer.contains(target));

/** A press next to a menu closes the menu, and not also the dialog below it. */
export const isPressForLayerAbove = (layer: Layer): boolean => above(layer).some((l) => l.closesOnPress);
