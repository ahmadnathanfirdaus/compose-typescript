import { compositionLocalOf } from "../../framework.ts";

/** The ids that a dialog is named and described by. */
export const LocalDialog = compositionLocalOf<{ titleId: string; textId: string } | undefined>(() => undefined);
