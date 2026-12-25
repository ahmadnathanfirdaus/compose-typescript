import { InteractionModifier } from "./modifier/interaction.ts";

export { px, type Sides, type Size } from "./modifier/units.ts";

/**
 * An immutable modifier chain, like Modifier in Compose. The methods live in ./modifier, one file per topic.
 *
 * Key difference: everything lands on ONE HTML element, so `padding().background()` equals
 * `background().padding()`. Wrap with Box when separate layers are needed.
 *
 * Modifiers from other folders are functions that return a chain: `Modifier.padding(8).then(animateContentSize())`.
 */
export class ModifierChain extends InteractionModifier {}

export const Modifier = new ModifierChain();
