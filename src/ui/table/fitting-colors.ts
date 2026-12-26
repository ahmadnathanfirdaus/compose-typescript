import { mix } from "../../framework.ts";
import { contentOn } from "../overlay/content-on.ts";

interface Given {
  readonly container?: string;
  readonly content?: string;
  readonly label?: string;
}
/** Somebody who only gives another container gets text on it that can be read, also the quieter one. */
export const fittingColors = <C extends Given>(colors: C | undefined): C & Given => {
  const { container, content, label } = colors ?? {};
  const fits = content ?? (container && contentOn(container));
  // What lies on something else keeps the text color of that.
  if (!container || !fits || fits === "inherit") return { ...colors } as C & Given;
  return { ...colors, content: fits, label: label ?? mix(fits, 75, container) } as C & Given;
};
