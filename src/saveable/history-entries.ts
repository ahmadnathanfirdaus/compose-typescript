import { EntryStorage, newEntryId } from "./entry-storage.ts";
import { SaveableStateRegistry } from "./registry.ts";
import { RetainedValuesStore } from "./retained-values.ts";

interface Entry {
  id: string;
  /** Place in the history, counted from the first page of this visit. */
  position: number;
}
const isEntry = (v: any): v is Entry => typeof v?.id === "string" && typeof v?.position === "number";

/** Every build gives its files other names, except in dev. */
const buildVersion = (): string =>
  [...document.querySelectorAll<HTMLScriptElement>("script[type=module][src]")].map((script) => script.src).join(" ");

/**
 * Ties saved and retained values to the entries of the browser history. The id of an entry lives in history.state,
 * which the browser keeps through reloads and returns on back and forward; the values are stored elsewhere under that id.
 */
export class HistoryEntries {
  readonly saveable = new SaveableStateRegistry();
  readonly retained = new RetainedValuesStore();
  /** The entry whose page is on screen. While the next page loads this is still the old one. */
  private shown: Entry | null = null;
  private storage: EntryStorage | null = null;

  /** Called once, before the first composition in the browser. */
  open(hydrating: boolean): void {
    this.storage = new EntryStorage(buildVersion());
    this.shown = this.current();
    this.saveable.restore(this.storage.read(this.shown.id));
    if (hydrating) this.saveable.gate.close();
  }
  /** The exported HTML has been taken over, so restored values may show up now. */
  finishHydration(): void {
    this.saveable.gate.open();
  }

  save(): void {
    if (this.shown) this.storage?.write(this.shown.id, this.saveable.performSave());
  }

  /** history.state for a navigation. `replace` gives up the entry that is on screen now. */
  next(replace: boolean): { entry: Entry } {
    const from = this.current();
    if (!replace) return { entry: this.after(from) };
    this.storage?.remove(from.id);
    this.retained.releaseEntry(from.id);
    if (this.shown?.id === from.id) this.shown = null;
    return { entry: { id: newEntryId(), position: from.position } };
  }

  /** The address changed but the page stays, and with it everything it remembers. */
  stay(): void {
    const next = this.current();
    if (next.id !== this.shown?.id) this.save();
    this.shown = next;
  }

  /** Runs `swap`, which puts the page of the current address on screen. */
  switchPage(swap: () => void): void {
    this.save();
    const from = this.shown;
    const to = this.current();
    this.shown = to;
    this.saveable.restore(this.storage?.read(to.id) ?? {});
    if (from?.id === to.id) swap();
    else this.retained.switchPage(from, to.id, swap);
  }

  /** The entry of the address bar. One made by the browser itself, for example by an #anchor, gets its id here. */
  private current(): Entry {
    const known = history.state?.entry;
    if (isEntry(known)) return known;
    const entry = this.shown ? this.after(this.shown) : { id: newEntryId(), position: 0 };
    history.replaceState({ ...history.state, entry }, "");
    return entry;
  }
  private after({ position }: Entry): Entry {
    this.retained.releaseAfter(position);
    return { id: newEntryId(), position: position + 1 };
  }
}
