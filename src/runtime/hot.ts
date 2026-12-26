/** Hot reload in dev. Only imported by code the plugin adds in dev, so builds never contain it. */
import { activeCompositions, flushSync, setLatestVersion } from "./composer.ts";

type Fn = (...args: any[]) => any;

/** One composable across all its versions. */
interface Family {
  current: Fn;
  /** Key of the module it is written in. */
  file: string;
}
interface HotModule {
  signature: string;
  families: Map<string, Family>;
  /** Composables replaced since the last applied update. */
  changed: Set<Family>;
  /** true once a new version registered itself and waits to be applied. */
  pending: boolean;
  needsReload: boolean;
}

const modules = new Map<string, HotModule>();
const familyOf = new WeakMap<Fn, Family>();
let failed = false;
let reloadPage = () => location.reload();

setLatestVersion((fn) => familyOf.get(fn)?.current ?? fn);

/** Runs at the end of every hot module, both the first time and after each edit. */
export const registerModule = (file: string, signature: string, composables: Record<string, Fn>): void => {
  let module = modules.get(file);
  if (!module) {
    module = { signature, families: new Map(), changed: new Set(), pending: false, needsReload: false };
    modules.set(file, module);
  } else {
    module.pending = true;
    module.needsReload ||= module.signature !== signature;
  }
  for (const [name, fn] of Object.entries(composables)) {
    const family = module.families.get(name);
    if (family) {
      family.current = fn;
      module.changed.add(family);
      familyOf.set(fn, family);
    } else {
      const created = { current: fn, file };
      module.families.set(name, created);
      familyOf.set(fn, created);
    }
  }
};

/** Reruns every visible composable of a module with its new code, or reloads the page when that is not safe. */
export const applyUpdate = (file: string): void => {
  const module = modules.get(file);
  // Not pending means the new version is no longer hot-reloadable, so it did not register.
  if (failed || !module?.pending || module.needsReload) return reloadPage();
  const { changed } = module;
  module.changed = new Set();
  module.pending = false;
  try {
    for (const composition of activeCompositions()) {
      composition.invalidateWhere((g) => {
        const family = g.fn && familyOf.get(g.fn);
        return Boolean(family && changed.has(family));
      });
    }
    flushSync();
  } catch (error) {
    // The tree is half updated now, so the next edit starts from a clean page.
    failed = true;
    console.error("Hot reload failed. Fix the error, and the page reloads by itself.", error);
  }
};

/** Key of the hot module that a composable is written in. */
export const hotFileOf = (fn: Fn): string | undefined => familyOf.get(fn)?.file;

/** For tests: replaces the page reload. */
export const setReloadPage = (reload: () => void): void => {
  reloadPage = reload;
  failed = false;
};
