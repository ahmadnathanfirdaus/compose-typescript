import { DisposableEffect } from "../runtime/effects.ts";
import { remember } from "../runtime/remember.ts";
import { mutableStateOf, type State } from "../runtime/state.ts";

/** false in exported HTML and in the first composition, which have to be the same. */
export const rememberMounted = (): State<boolean> => {
  const mounted = remember(() => mutableStateOf(false));
  DisposableEffect(mounted, () => { mounted.value = true; });
  return mounted;
};
