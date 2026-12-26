import { Announcement, LocalRouter, Modifier, rememberDelayedVisible } from "compose-typescript";
import { LinearProgress } from "compose-typescript/material";

/** The line at the top while moving to a page that takes longer than usual. */
export const PageProgress = () => {
  const isNavigating = LocalRouter.current.isNavigating.value;
  const isVisible = rememberDelayedVisible(isNavigating, { delayMillis: 300, minVisibleMillis: 200 }).value;
  Announcement(isVisible ? "Loading page" : "");
  if (isVisible) LinearProgress({ contentDescription: "Loading page", modifier: Modifier.position("fixed", { top: 0, left: 0, right: 0 }).zIndex(1300) });
};
