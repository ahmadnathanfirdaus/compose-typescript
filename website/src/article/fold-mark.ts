import { Icon, Modifier } from "compose-typescript";

/** The arrow of a <details>. The framework turns it around while the element is open. */
export const FoldMark = () => Icon("M6 9l6 6 6-6", { size: 18, modifier: Modifier.attr("data-k-chevron", "") });
