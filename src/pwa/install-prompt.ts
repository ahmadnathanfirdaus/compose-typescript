import { DisposableEffect } from "../runtime/effects.ts";
import { remember } from "../runtime/remember.ts";
import { mutableStateOf } from "../runtime/state.ts";

/** Only Chrome, Edge, and other browsers built on Chromium have this. */
interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<unknown>;
  readonly userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

/**
 * How to install where the browser has no question of its own. Show the steps in your own words:
 * - "ios": the share button, then "Add to Home Screen".
 * - "ios-open-safari": inside another app, such as a chat app. The page has to be opened in Safari first.
 * - "mac-safari": File, then "Add to Dock".
 */
export type InstallGuide = "ios" | "ios-open-safari" | "mac-safari";

const promptEvent = mutableStateOf<BeforeInstallPromptEvent | null>(null);
const installedNow = mutableStateOf(false);

/** The event comes once, often before the button that uses it is on the page. */
export const catchInstallPrompt = (): void => {
  addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    promptEvent.value = event as BeforeInstallPromptEvent;
  });
  addEventListener("appinstalled", () => {
    promptEvent.value = null;
    installedNow.value = true;
  });
};

/** The page runs as an installed app, without the bars of the browser. */
export const isRunningInstalled = (): boolean =>
  Boolean((navigator as { standalone?: boolean }).standalone) ||
  ["standalone", "minimal-ui", "fullscreen", "window-controls-overlay"].some((mode) => matchMedia(`(display-mode: ${mode})`).matches);

export const isAppleMobile = (): boolean =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

export const findInstallGuide = (): InstallGuide | null => {
  const { userAgent } = navigator;
  // Browsers on an iPhone name themselves; the window inside another app does not.
  if (isAppleMobile()) return /Safari\//.test(userAgent) ? "ios" : "ios-open-safari";
  const [, version] = /Version\/(\d+).*Safari\//.exec(userAgent) ?? [];
  return /Macintosh/.test(userAgent) && Number(version) >= 17 && !/Chrom/.test(userAgent) ? "mac-safari" : null;
};

class InstallPromptState {
  private readonly device = mutableStateOf<{ isInstalled: boolean; guide: InstallGuide | null } | null>(null);

  /** true when install() can show the question of the browser. */
  get canInstall(): boolean {
    return this.device.value !== null && promptEvent.value !== null;
  }
  /** Steps to explain when the browser cannot ask. null when canInstall is true, and where installing is not possible. */
  get guide(): InstallGuide | null {
    return this.canInstall || this.isInstalled ? null : this.device.value?.guide ?? null;
  }
  /** Installed just now, or this page runs as the installed app. A tab cannot see an app that was installed earlier. */
  get isInstalled(): boolean {
    return installedNow.value || Boolean(this.device.value?.isInstalled);
  }
  /** Shows the question of the browser. Call it from a click. It can be shown once; the browser offers it again on a later visit. */
  readonly install = async (): Promise<"accepted" | "dismissed" | "unavailable"> => {
    const event = promptEvent.value;
    if (!event) return "unavailable";
    promptEvent.value = null;
    await event.prompt();
    return (await event.userChoice).outcome;
  };
  readonly enter = (): void => {
    this.device.value = { isInstalled: isRunningInstalled(), guide: findInstallGuide() };
  };
}
export type InstallPrompt = Pick<InstallPromptState, "canInstall" | "guide" | "isInstalled" | "install">;

/**
 * For a button that installs the app. Needs the `pwa` option of the plugin.
 *
 *   const prompt = rememberInstallPrompt();
 *   if (prompt.canInstall) Button({ onClick: () => void prompt.install() }, () => Text("Install"));
 *   else if (prompt.guide === "ios") Text("Tap the share button, then Add to Home Screen.");
 */
export const rememberInstallPrompt = (): InstallPrompt => {
  const state = remember(() => new InstallPromptState());
  DisposableEffect(state, state.enter);
  return state;
};
