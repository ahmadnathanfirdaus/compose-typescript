import { compositionLocalOf, type ModifierChain } from "../../framework.ts";
import type { ColorName } from "../theme/color-roles.ts";

export interface TabsColors {
  readonly content?: string;
  readonly selected?: string;
  readonly indicator?: string;
}
/** What a row of tabs says to its tabs. */
export interface TabsScope {
  /** They are links to pages, and not tabs with panels. */
  isNavigation: boolean;
  isVertical: boolean;
  isFullWidth: boolean;
  value: string | undefined;
  textColor: ColorName | "inherit";
  indicatorColor: ColorName;
  colors: TabsColors;
  indicator: ModifierChain | undefined;
}
export const LocalTabsScope = compositionLocalOf<TabsScope>(() => {
  throw new Error("Tab has to be inside Tabs.");
});

/** What a TabContext says to the tabs and the panels in it. */
export interface TabContextState {
  id: string;
  value: string;
  onValueChange: (value: string) => void;
}
export const LocalTabContext = compositionLocalOf<TabContextState | undefined>(() => undefined);
