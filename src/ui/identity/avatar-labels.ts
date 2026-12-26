import { compositionLocalOf } from "../../framework.ts";

export type AvatarStatus = "online" | "away" | "busy" | "offline";
/** Read by screen readers. The mark itself has another shape for every status, not only another color. */
export interface AvatarLabels extends Record<AvatarStatus, string> {
  /** Who is behind the "+3" of a group. `names` can be shorter than `count` when the app only has some of them. */
  more: (count: number, names: readonly string[]) => string;
}

const ENGLISH: AvatarLabels = {
  online: "online", away: "away", busy: "busy", offline: "offline",
  more: (count, names) => (names.length ? `${count} more: ${names.join(", ")}${names.length < count ? ", ..." : ""}` : `${count} more`),
};

/**
 * Words for every Avatar and AvatarGroup below it, so they are given once per language:
 *
 *   CompositionLocalProvider([LocalAvatarLabels.provides({ online: stringResource("online"), ... })], content);
 */
export const LocalAvatarLabels = compositionLocalOf<Partial<AvatarLabels>>(() => ({}));
export const avatarLabels = (own?: Partial<AvatarLabels>): AvatarLabels => ({ ...ENGLISH, ...LocalAvatarLabels.current, ...own });
