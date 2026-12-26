const CONTROLS = "a[href],button,input,select,textarea,label,summary,[contenteditable]";
const siblings = (row: HTMLElement): HTMLElement[] => [...row.parentElement!.querySelectorAll<HTMLElement>(":scope > tr[tabindex]")];

export interface RowActions {
  onChoose: () => void;
  onFocus: () => void;
}

/** A row that can be chosen: with a click, or with Enter and Space after the arrow keys went to it. */
export const rowEvents = ({ onChoose, onFocus }: RowActions) => ({
  click: (e: MouseEvent) => {
    const row = e.currentTarget as HTMLElement;
    const control = (e.target as HTMLElement).closest(CONTROLS);
    // The end of selecting text is a click as well.
    const isSelecting = getSelection()?.type === "Range" && row.contains(getSelection()!.anchorNode);
    if (!(control && row.contains(control)) && !isSelecting) onChoose();
  },
  focus: onFocus,
  keydown: (e: KeyboardEvent) => {
    const row = e.currentTarget as HTMLElement;
    if (e.target !== row || e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey) return;
    const rows = siblings(row);
    const at = rows.indexOf(row);
    const next = { ArrowDown: rows[at + 1], ArrowUp: rows[at - 1], Home: rows[0], End: rows.at(-1) }[e.key];
    const isChoosing = e.key === "Enter" || e.key === " ";
    if (!isChoosing && !["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    if (isChoosing && !e.repeat) onChoose();
    next?.focus();
  },
});
