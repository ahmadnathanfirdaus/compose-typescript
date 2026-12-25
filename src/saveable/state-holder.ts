import { compose, currentGroup, key, slotGroup, takeChild, type Content } from "../runtime/composer.ts";
import { CompositionLocalProvider } from "../runtime/composition-local.ts";
import { PATH_ROOT } from "./composition-path.ts";
import { LocalSaveableStateRegistry, RestoreGate, SaveableStateRegistry, type SavedValues } from "./registry.ts";
import { rememberSaveable } from "./remember-saveable.ts";
import { ADOPT, mapSaver } from "./saver.ts";

type Id = string | number;
const nameOf = (id: Id): string => `${typeof id}:${id}`;

/** Keeps rememberSaveable values of content that is taken away and shown again, such as the panels behind tabs. */
export class SaveableStateHolder {
  private readonly saved = new Map<string, SavedValues>();
  private readonly live = new Map<string, SaveableStateRegistry>();
  /** Removed while visible: not stored again when it leaves. */
  private readonly forgotten = new Set<string>();
  private gate = new RestoreGate();

  /** Everything rememberSaveable below `content` is stored under `id`, which has to be unique within this holder. */
  readonly SaveableStateProvider = (id: Id, content: Content): void => {
    key(id, () => this.provide(id, content));
  };

  /**
   * The same for content inside ReusableContent, whose elements stay when the id changes. Values are found again
   * wherever the content shows up next, so rows can move between slots.
   */
  readonly ReusableStateProvider = (id: Id, content: Content): void => {
    compose(takeChild(currentGroup("ReusableStateProvider"), PATH_ROOT, false), () => this.provide(id, content), []);
  };

  private provide(id: Id, content: Content): void {
    const name = nameOf(id);
    this.gate = LocalSaveableStateRegistry.current?.gate ?? this.gate;
    const g = slotGroup("saveable-state");
    const registry = (g.slot ??= this.open(name)) as SaveableStateRegistry;
    // This group comes before the content, so it is disposed first and still finds every value.
    g.onDispose = () => this.close(name, registry);
    CompositionLocalProvider([LocalSaveableStateRegistry.provides(registry)], content);
  }

  /** Forgets what was stored, so the content starts clean the next time it is shown. */
  removeState(id: Id): void {
    const name = nameOf(id);
    this.saved.delete(name);
    if (this.live.has(name)) this.forgotten.add(name);
  }

  private open(name: string): SaveableStateRegistry {
    if (this.live.has(name)) throw new Error(`SaveableStateProvider: the id "${name.slice(name.indexOf(":") + 1)}" is used twice.`);
    const registry = new SaveableStateRegistry(this.gate);
    registry.restore(this.saved.get(name) ?? {});
    this.live.set(name, registry);
    return registry;
  }
  private close(name: string, registry: SaveableStateRegistry): void {
    if (!this.forgotten.delete(name)) this.saved.set(name, registry.performSave());
    this.live.delete(name);
  }

  collect(): Record<string, SavedValues> | undefined {
    const all = new Map(this.saved);
    for (const [name, registry] of this.live) if (!this.forgotten.has(name)) all.set(name, registry.performSave());
    const filled = [...all].filter(([, values]) => Object.keys(values).length);
    return filled.length ? Object.fromEntries(filled) : undefined;
  }
  load(saved: Record<string, SavedValues>): this {
    for (const [name, values] of Object.entries(saved)) {
      this.saved.set(name, values);
      this.live.get(name)?.restore(values);
    }
    return this;
  }
  [ADOPT](restored: SaveableStateHolder): void {
    this.load(Object.fromEntries(restored.saved));
  }
}

const holderSaver = mapSaver<SaveableStateHolder, Record<string, SavedValues>>({
  save: (holder) => holder.collect(),
  restore: (saved) => new SaveableStateHolder().load(saved),
});

/**
 *   const holder = rememberSaveableStateHolder();
 *   holder.SaveableStateProvider(tab.value, () => TabContent(tab.value));
 */
export const rememberSaveableStateHolder = (): SaveableStateHolder =>
  rememberSaveable(() => new SaveableStateHolder(), { saver: holderSaver });
