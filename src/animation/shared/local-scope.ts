import { compositionLocalOf } from "../../runtime/composition-local.ts";
import type { SharedTransitionScope } from "./shared-transition-scope.ts";

/** In a file of its own, so a screen can hand on a scope without downloading the code that animates. */
export const LocalSharedTransitionScope = compositionLocalOf<SharedTransitionScope | null>(() => null);
