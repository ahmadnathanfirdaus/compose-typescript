import { settleTranslations } from "../i18n/translations.ts";
import { reloadForNewCode, DownloadError } from "../router/page-code.ts";
import { currentGroup } from "../runtime/composer.ts";
import { DisposableEffect } from "../runtime/effects.ts";
import { mutableStateOf } from "../runtime/state.ts";
import { Element } from "../foundation/element.ts";

type Composable<Args extends unknown[]> = (...args: Args) => void;
/** A module whose default export is the composable, or the composable itself: `import("./a.ts").then((m) => m.Player)`. */
type Loader<Args extends unknown[]> = () => Promise<Composable<Args> | { default: Composable<Args> }>;

export interface LazyComposableOptions<Args extends unknown[]> {
  /** Shown while the code is on its way, with the same arguments. Give it the size of the real thing, so nothing jumps. */
  placeholder?: Composable<Args>;
  /** Shown when the download failed, with the arguments of the composable at the end. The default is a short text in English with a button. */
  error?: (error: unknown, retry: () => void, ...args: Args) => void;
}
export interface LazyComposable<Args extends unknown[]> extends Composable<Args> {
  /** Starts the download early, e.g. on hover. Never rejects; showing the composable tries again. */
  preload(): Promise<void>;
}

type Status<Args extends unknown[]> =
  | { kind: "waiting" }
  | { kind: "ready"; composable: Composable<Args> }
  | { kind: "failed"; error: unknown };

/** By the id the plugin gives them, so a page made on the server can name the ones it shows. */
const known = new Map<string, { preload(): Promise<void> }>();

/** What one render on the server came across. Only set while composing, which never waits, so requests cannot mix. */
interface Usage {
  ids: Set<string>;
  missing: Promise<void>[];
}
let usage: Usage | null = null;
export const trackLazy = <T>(render: () => T): { result: T; usage: Usage } => {
  const before = usage;
  const own: Usage = (usage = { ids: new Set(), missing: [] });
  try {
    return { result: render(), usage: own };
  } finally {
    usage = before;
  }
};

/** Downloads the parts that are in the HTML already. One may contain another, which is only known after the first. */
export const preloadLazy = async (ids: string[]): Promise<void> => {
  let waiting = ids;
  for (;;) {
    const found = waiting.filter((id) => known.has(id));
    if (!found.length) return;
    await Promise.all(found.map((id) => known.get(id)!.preload()));
    waiting = waiting.filter((id) => !found.includes(id));
  }
};

const DefaultError = (_error: unknown, retry: () => void): void => {
  Element("div", {}, () => {
    Element("p", { text: "This part could not be loaded." });
    Element("button", { attrs: { type: "button" }, on: { click: retry }, text: "Try again" });
  });
};

/**
 * A composable whose code is downloaded when it is first shown, for heavy parts such as a player, a cropper, or a picker.
 * Put it at the top level of a file. On exported and server-made pages it is in the HTML like everything else.
 *
 *   const VideoPost = lazyComposable(() => import("./video-post.ts"), { placeholder: () => Skeleton() });
 *   VideoPost({ post });
 *
 * `id` is added by the plugin.
 */
export const lazyComposable = <Args extends unknown[]>(
  load: Loader<Args>, options: LazyComposableOptions<Args> = {}, id?: string,
): LazyComposable<Args> => {
  const status = mutableStateOf<Status<Args>>({ kind: "waiting" });
  let loading: Promise<void> | null = null;
  let failures = 0;

  // Its texts are on their way as soon as its code has run.
  const download = (): Promise<void> => loading ??= load().then((loaded) => settleTranslations().then(() => loaded)).then(
    (loaded) => { status.value = { kind: "ready", composable: typeof loaded === "function" ? loaded : loaded.default }; },
    (cause) => {
      loading = null;
      failures++;
      throw new DownloadError("a part of this page", cause);
    },
  );
  const attempt = async (): Promise<void> => {
    if (status.value.kind === "failed") status.value = { kind: "waiting" };
    await download().catch((error) => { status.value = { kind: "failed", error }; });
  };
  const retry = async (): Promise<void> => {
    await attempt();
    // Some browsers remember a failed import, and after a deployment the file is gone. The person asked, so a reload is fine.
    if (status.value.kind === "failed" && failures > 1) await reloadForNewCode();
  };

  const Lazy = (...args: Args): void => {
    const now = status.value;
    const { interactive } = currentGroup("lazyComposable").root.host;
    if (!interactive) {
      if (id) usage?.ids.add(id);
      if (now.kind === "waiting") usage?.missing.push(download());
    }
    // After a failure, showing it again elsewhere is a new attempt.
    DisposableEffect(true, () => {
      if (status.value.kind !== "ready") void attempt();
    });
    if (now.kind === "ready") {
      const Loaded = now.composable;
      Loaded(...args);
    } else if (now.kind === "failed") {
      const ErrorView = options.error ?? DefaultError;
      ErrorView(now.error, () => void retry(), ...args);
    } else {
      const Placeholder = options.placeholder;
      if (Placeholder) Placeholder(...args);
    }
  };
  const lazy = Object.assign(Lazy, { preload: () => download().catch(() => {}) });
  if (id) known.set(id, lazy);
  return lazy;
};
