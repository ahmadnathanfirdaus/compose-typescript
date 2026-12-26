import { CompositionLocalProvider, compositionLocalOf, type Content } from "../../framework.ts";

const LocalEnabled = compositionLocalOf(() => true);

/** Internal: whether a control is on. What is around it can switch it off, but not on again. */
export const isEnabledHere = (own: boolean | undefined): boolean => own !== false && LocalEnabled.current;
/** Internal: switches off everything inside that is a control of this design system. */
export const provideEnabled = (enabled: boolean, content: Content): void => {
  if (enabled) content();
  else CompositionLocalProvider([LocalEnabled.provides(false)], content);
};
