import { Modifier, widgetCss, type WithTag } from "../../framework.ts";
import { actionsRow } from "../layout/actions-row.ts";
import { slot, type ActionsDefaults, type SlotDefaults } from "../layout/slot.ts";

export interface CardContentDefaults extends SlotDefaults {}
export interface CardActionsDefaults extends ActionsDefaults {}
export interface CardContentProps extends WithTag, CardContentDefaults {}
export interface CardActionsProps extends WithTag, CardActionsDefaults {}
declare module "../look/customize.ts" {
  interface MaterialComponents { cardContent: CardContentDefaults; cardActions: CardActionsDefaults }
}

const useContentCss = widgetCss("material-card", ["[data-m-card-content]{--m-card-end:initial}[data-m-card-content]:last-child{--m-card-end:24px}"]);
/** The words of a Card. As the last thing in it, it has more room below. */
export const CardContent = slot<CardContentDefaults>("cardContent", () => {
  useContentCss();
  return Modifier.padding(16).css({ "padding-bottom": "var(--m-card-end,16px)" }).attr("data-m-card-content", "");
});

/** The buttons of a Card, in a row. */
export const CardActions = slot<CardActionsDefaults>("cardActions", (p) => actionsRow(p, false));
