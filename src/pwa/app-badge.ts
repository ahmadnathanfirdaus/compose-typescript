import { DisposableEffect } from "../runtime/effects.ts";
import { remember } from "../runtime/remember.ts";
import { mutableStateOf, type State } from "../runtime/state.ts";

interface BadgeNavigator {
  setAppBadge?(count?: number): Promise<void>;
  clearAppBadge?(): Promise<void>;
}

/** Sets the number on the icon of the installed app; 0 takes it away. false when this browser cannot. */
export const setAppBadge = async (count: number): Promise<boolean> => {
  const badge = navigator as BadgeNavigator;
  if (!badge.setAppBadge) return false;
  try {
    await (count > 0 ? badge.setAppBadge(count) : badge.clearAppBadge?.());
    return true;
  } catch {
    return false; // not installed, or notifications are not allowed on an iPhone
  }
};

export interface AppBadge {
  /** false until mounted, and in browsers without it. */
  readonly isSupported: boolean;
}

/**
 * Keeps the number on the icon of the installed app equal to `count`, e.g. unread messages. The number stays when the
 * app is closed, and the service worker changes it when a push message arrives. On an iPhone it needs the permission for notifications.
 */
export const rememberAppBadge = (count: number): AppBadge => {
  const supported: State<boolean> & { value: boolean } = remember(() => mutableStateOf(false));
  DisposableEffect(count, () => {
    void setAppBadge(count);
  });
  DisposableEffect(true, () => {
    supported.value = "setAppBadge" in navigator;
  });
  return { isSupported: supported.value };
};
