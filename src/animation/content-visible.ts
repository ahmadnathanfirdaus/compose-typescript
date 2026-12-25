import { compositionLocalOf } from "../runtime/composition-local.ts";

/** false inside AnimatedContent and AnimatedVisibility for content that is on its way out. */
export const LocalContentVisible = compositionLocalOf<boolean>(() => true);
