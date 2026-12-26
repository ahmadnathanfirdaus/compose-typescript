import { contentColorFor } from "../content/content-color.ts";
import { readableOn } from "../theme/color-from-accent.ts";

/** The text color for any container. Always solid, also on a container that lets something shine through. */
export const contentOn = (container: string): string =>
  /^(transparent|none|inherit|currentcolor)$/i.test(container) ? "inherit" : (contentColorFor(container) ?? readableOn(container));
