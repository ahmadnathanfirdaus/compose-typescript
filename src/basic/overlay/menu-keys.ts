/** On the item that gets the focus when its menu opens. Not `autofocus`, which would also take the focus while a page loads. */
export const FIRST = "data-k-first";

/** The items of this menu, without those of the submenus inside it. */
export const menuItems = (menu: HTMLElement): HTMLElement[] =>
  [...menu.querySelectorAll<HTMLElement>("[role^=menuitem]:not([disabled])")].filter((item) => item.closest("[role=menu]") === menu);

/** What had the focus when a menu opened that belongs to a place on the screen and not to a button. */
const openers = new WeakMap<Element, HTMLElement>();
export const setOpener = (menu: Element, opener: HTMLElement | null): void => { if (opener) openers.set(menu, opener); };

/** The button that opened this menu, or for a submenu the one that opened the first menu. */
export const openerOf = (menu: Element): HTMLElement | null => {
  let first = menu;
  for (let outer: Element | null | undefined = menu; outer; outer = outer.parentElement?.closest("[role=menu]")) first = outer;
  return openers.get(first) ?? buttonOf(first);
};

/** The button next to a menu. The menu itself can hold others, for its submenus. */
export const buttonOf = (menu: Element): HTMLElement | null =>
  [...menu.parentElement?.querySelectorAll<HTMLElement>("[aria-haspopup=menu]") ?? []].find((button) => !menu.contains(button)) ?? null;

const PAUSE = 500;

/** Moves through the items of a menu: arrows, Home, End, and typing the first letters. */
export class MenuKeys {
  private typed = "";
  private lastKey = 0;

  /** true when the key was used. */
  handle(menu: HTMLElement, e: KeyboardEvent): boolean {
    if (e.ctrlKey || e.metaKey || e.altKey) return false;
    const items = menuItems(menu);
    const at = items.indexOf(document.activeElement as HTMLElement);
    const next = { ArrowDown: at + 1, ArrowUp: at < 0 ? -1 : at - 1, Home: 0, End: -1 }[e.key];
    if (next !== undefined) {
      items.at(next % items.length)?.focus();
      return true;
    }
    return this.search(items, at, e);
  }

  private search(items: HTMLElement[], at: number, e: KeyboardEvent): boolean {
    const isRecent = e.timeStamp - this.lastKey < PAUSE;
    // A space belongs to the search once it has started, and presses the item otherwise.
    if (e.key.length !== 1 || (e.key === " " && !(isRecent && this.typed))) return false;
    this.typed = (isRecent ? this.typed : "") + e.key.toLowerCase();
    this.lastKey = e.timeStamp;
    // The same letter again goes on to the next item that starts with it.
    const repeated = [...this.typed].every((c) => c === this.typed[0]);
    const text = repeated ? this.typed[0] : this.typed;
    const start = repeated ? at + 1 : Math.max(0, at);
    const inOrder = [...items.slice(start), ...items.slice(0, start)];
    inOrder.find((item) => item.textContent!.trim().toLowerCase().startsWith(text))?.focus();
    return true;
  }
}
