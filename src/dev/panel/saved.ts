/** What the panel remembers. Its place is for good, whether it is open and what it changed on the page only for this tab. */
export type Dock = "right" | "bottom" | "left";
export interface PageChanges {
  /** Size of the text in percent. */
  text?: number;
  isRightToLeft?: boolean;
  /** Chosen values of themes, such as { "ui:density": "compact" }. */
  choices?: Record<string, string>;
}
export interface Saved {
  dock: Dock;
  width: number;
  height: number;
  tab: string;
  /** Which composables the tree shows. */
  shows: "own" | "called" | "all";
  isFlashing: boolean;
  handle: { side: "left" | "right"; top: number };
  isOpen: boolean;
  page: PageChanges;
}

const KEY = "compose-typescript:panel";
const DEFAULTS: Saved = {
  dock: "right", width: 440, height: 360, tab: "tree", shows: "own", isFlashing: true, handle: { side: "right", top: 0.7 }, isOpen: false, page: {},
};
const OF_THIS_TAB = ["isOpen", "page"] as const;

const read = (storage: () => Storage): Partial<Saved> => {
  try {
    return JSON.parse(storage().getItem(KEY) ?? "{}") as Partial<Saved>;
  } catch {
    return {}; // blocked by the browser, or changed by hand
  }
};
const write = (storage: () => Storage, value: object): void => {
  try {
    storage().setItem(KEY, JSON.stringify(value));
  } catch {
    // Then it is forgotten with the next reload.
  }
};

export const readSaved = (): Saved => ({ ...DEFAULTS, ...read(() => localStorage), ...read(() => sessionStorage) });

export const save = (changes: Partial<Saved>): void => {
  const all = { ...readSaved(), ...changes };
  const ofTab = Object.fromEntries(OF_THIS_TAB.map((name) => [name, all[name]]));
  if (OF_THIS_TAB.some((name) => name in changes)) write(() => sessionStorage, ofTab);
  if (Object.keys(changes).some((name) => !(OF_THIS_TAB as readonly string[]).includes(name))) {
    write(() => localStorage, Object.fromEntries(Object.entries(all).filter(([name]) => !(name in ofTab))));
  }
};
