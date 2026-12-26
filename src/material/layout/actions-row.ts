import { Modifier, type ModifierChain } from "../../framework.ts";
import type { ActionsDefaults } from "./slot.ts";

/** Internal: buttons next to each other, and below each other where there is no room. */
export const actionsRow = ({ disableSpacing }: ActionsDefaults, end: boolean): ModifierChain =>
  Modifier.css({ display: "flex", "flex-wrap": "wrap", "align-items": "center", gap: disableSpacing ? "0" : "8px", ...(end && { "justify-content": "flex-end" }) }).padding(8);
