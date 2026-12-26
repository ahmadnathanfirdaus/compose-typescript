import { compositionLocalOf } from "../../framework.ts";

/** Whether something around it reads new content aloud already, such as a Snackbar. An alert in it would be heard twice. */
export const LocalAnnounced = compositionLocalOf(() => false);
