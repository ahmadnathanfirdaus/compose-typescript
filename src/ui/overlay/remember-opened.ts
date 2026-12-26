import { remember } from "../../framework.ts";

/** false until it opens for the first time. Up to then it costs nothing: there can be a menu on every row of a long list. */
export const rememberOpened = (open: boolean): boolean => {
  const kept = remember(() => ({ opened: false }));
  if (open) kept.opened = true;
  return kept.opened;
};
