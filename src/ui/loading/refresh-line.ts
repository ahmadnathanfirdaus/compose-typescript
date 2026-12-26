import { Modifier, rememberDelayedVisible } from "../../framework.ts";
import { LinearProgressIndicator } from "../feedback/progress.ts";

/** A thin line over the top edge of content that is being refreshed, so nothing moves. The parent needs a position. */
export const RefreshLine = (active: boolean, label: string): void => {
  if (rememberDelayedVisible(active).value) {
    LinearProgressIndicator({ label, modifier: Modifier.position("absolute", { top: 0, left: 0, right: 0 }).height(4).borderRadius(0).zIndex(1) });
  }
};
