import { currentGroup, withForcing, type Content, type Group } from "./composer.ts";
import { mutableStateOf } from "./state.ts";

/** What a provider keeps per local: a state, or for static locals a plain object nobody observes. */
interface Provided<T> {
  value: T;
}

export class CompositionLocal<T> {
  /** Its place in the code, where tools find its name. Dev only. */
  declare madeAt?: Error;

  constructor(private fallback: () => T, readonly isStatic = false) {
    if (import.meta.env.DEV) this.madeAt = new Error();
  }

  get current(): T {
    let g: Group | null = currentGroup("CompositionLocal.current");
    while (g) {
      const provided = g.locals?.get(this) as Provided<T> | undefined;
      if (provided) return provided.value;
      g = g.parent;
    }
    return this.fallback();
  }

  provides(value: T): ProvidedValue {
    return { local: this as CompositionLocal<any>, value };
  }
}

export interface ProvidedValue {
  local: CompositionLocal<any>;
  value: unknown;
}

/** Reads are tracked: a new value reruns only the composables that read it. */
export const compositionLocalOf = <T>(fallback: () => T): CompositionLocal<T> => new CompositionLocal(fallback);

/**
 * Reads are not tracked, so they cost nothing, but a new value reruns everything inside the provider.
 * For values that practically never change, such as a service or a theme.
 */
export const staticCompositionLocalOf = <T>(fallback: () => T): CompositionLocal<T> => new CompositionLocal(fallback, true);

/** Values for everything inside, without passing them on. */
export const CompositionLocalProvider = (values: ProvidedValue[], content: Content): void => {
  const g = currentGroup("CompositionLocalProvider");
  const before = g.locals as Map<CompositionLocal<any>, Provided<unknown>> | null;
  const locals: typeof before = new Map();
  let force = false;
  for (const [local, value] of new Map(values.map((v) => [v.local, v.value]))) {
    const existing = before?.get(local);
    if (existing) {
      force ||= local.isStatic && !Object.is(existing.value, value);
      existing.value = value;
    }
    locals.set(local, existing ?? (local.isStatic ? { value } : mutableStateOf(value)));
  }
  // Readers followed another provider until now, so nothing told them about a local that is new here or gone.
  if (before) force ||= before.size !== locals.size || [...locals.keys()].some((local) => !before.has(local));
  g.locals = locals;
  withForcing(force, content);
};
