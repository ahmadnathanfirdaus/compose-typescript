import { compositionLocalOf, widgetCss } from "../../framework.ts";
import { Shape } from "../theme/theme.ts";

export type GroupOrientation = "horizontal" | "vertical";
/** The ButtonGroup around a button. */
export const LocalGroup = compositionLocalOf<GroupOrientation | undefined>(() => undefined);
export const GROUP = "data-m-group";

const ROW = `[${GROUP}=horizontal]`;
const COLUMN = `[${GROUP}=vertical]`;
const zero = (...names: string[]): string => names.map((name) => `--m-${name}:0px`).join(";");
/**
 * Which corners a button gives up, and which of its lines lies on that of its neighbor. They are variables that the button uses, so its
 * modifier still wins.
 */
export const useJoinedCss = widgetCss("material-joined", [
  `${ROW}:not([dir=rtl] *)>:not(:first-child),[dir=rtl] ${ROW}>:not(:last-child){${zero("tl", "bl")}}`,
  `${ROW}:not([dir=rtl] *)>:not(:last-child),[dir=rtl] ${ROW}>:not(:first-child){${zero("tr", "br")}}`,
  `${COLUMN}>:not(:first-child){${zero("tl", "tr")}}`, `${COLUMN}>:not(:last-child){${zero("bl", "br")}}`,
  `[${GROUP}]>:not(:first-child){--m-pull:-1px}`, `[${GROUP}]>:not(:last-child){--m-line:1px;--m-seam:transparent}`,
]);

/** The border radius of a button in a group. */
export const joinedCorners = (corner: string = Shape.borderRadius): string => ["tl", "tr", "br", "bl"].map((name) => `var(--m-${name},${corner})`).join(" ");
