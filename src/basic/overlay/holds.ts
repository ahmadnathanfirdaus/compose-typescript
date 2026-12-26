import type { ElementRef } from "../../host/types.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";

/** Fills a ref of the component itself, and leaves Modifier.ref() to the caller: an element has only one of those. */
export const holds = (ref: ElementRef<any>): ModifierChain => Modifier.attach({
  name: "holds+", key: ref, value: null,
  setup: (element) => { ref.current = element; },
});
