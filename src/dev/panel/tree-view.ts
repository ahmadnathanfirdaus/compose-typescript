import type { Group } from "../../runtime/composer.ts";
import { keyOf, nameOf, parentsOf } from "./composables.ts";
import { el, icon } from "./elements.ts";
import { previewOf, type TreeRow } from "./tree-rows.ts";

export const ROW_HEIGHT = 24;
/** Lines above and below what is visible. */
const SPARE = 8;
const STEP = 12;

export interface TreeViewEvents {
  onChoose(g: Group): void;
  onHover(g: Group | null): void;
  onToggle(g: Group, isOpen: boolean): void;
}
export interface TreeView {
  readonly element: HTMLElement;
  update(rows: readonly TreeRow[], chosen: Group | null): void;
  scrollTo(g: Group): void;
  focus(): void;
}

/** Only makes the lines that are visible, so the number of composables does not matter. */
export const createTreeView = ({ onChoose, onHover, onToggle }: TreeViewEvents): TreeView => {
  let rows: readonly TreeRow[] = [];
  let chosen: Group | null = null;
  const inner = el("div", { class: "rows", role: "presentation" });
  const element = el("div", { class: "tree", role: "tree", tabindex: 0, "aria-label": "Composables", "data-id": "tree" }, inner);
  const indexOf = (g: Group | null): number => rows.findIndex((row) => row.group === g);

  const line = ({ group, depth, hasChildren, isOpen, isAround }: TreeRow, index: number): HTMLElement => {
    const [key, preview] = [keyOf(group), previewOf(group)];
    const row = el("div", {
      class: `row${isAround ? " around" : ""}`, role: "treeitem", id: `row-${index}`, "data-index": index,
      "aria-level": depth + 1, "aria-selected": group === chosen, "aria-expanded": hasChildren ? isOpen : undefined,
    },
    el("span", { class: "twist", "data-twist": hasChildren }, hasChildren && icon("arrow")),
    el("span", { class: "composable" }, nameOf(group)),
    key !== null && el("span", { class: "key" }, `key=${key}`),
    preview !== null && el("span", { class: "preview" }, `"${preview}"`));
    row.style.top = `${index * ROW_HEIGHT}px`;
    row.style.paddingInlineStart = `${4 + depth * STEP}px`;
    return row;
  };
  const draw = (): void => {
    const first = Math.max(0, Math.floor(element.scrollTop / ROW_HEIGHT) - SPARE);
    const last = Math.min(rows.length, Math.ceil((element.scrollTop + element.clientHeight) / ROW_HEIGHT) + SPARE);
    inner.style.height = `${rows.length * ROW_HEIGHT}px`;
    inner.replaceChildren(...rows.slice(first, last).map((row, i) => line(row, first + i)));
    const at = indexOf(chosen);
    if (at >= first && at < last) element.setAttribute("aria-activedescendant", `row-${at}`);
    else element.removeAttribute("aria-activedescendant");
  };
  const reveal = (index: number): void => {
    const top = index * ROW_HEIGHT;
    if (top < element.scrollTop) element.scrollTop = top;
    else if (top + ROW_HEIGHT > element.scrollTop + element.clientHeight) element.scrollTop = top + ROW_HEIGHT - element.clientHeight;
    // Far inside, the name would be outside of a narrow panel.
    const start = rows[index].depth * STEP;
    if (start > element.scrollLeft + element.clientWidth - 160) element.scrollLeft = start - 48;
    else if (start < element.scrollLeft) element.scrollLeft = Math.max(0, start - 48);
  };
  const choose = (index: number): void => {
    const row = rows[Math.max(0, Math.min(rows.length - 1, index))];
    if (row) onChoose(row.group);
  };

  const rowAt = (event: Event): TreeRow | undefined => rows[Number((event.target as Element).closest<HTMLElement>("[data-index]")?.dataset.index ?? -1)];
  element.addEventListener("scroll", draw, { passive: true });
  element.addEventListener("click", (event) => {
    const row = rowAt(event);
    if (!row) return;
    if ((event.target as Element).closest("[data-twist]")?.hasAttribute("data-twist") && row.hasChildren) onToggle(row.group, !row.isOpen);
    else onChoose(row.group);
  });
  let hovered: Group | null = null;
  const hover = (g: Group | null): void => {
    if (g === hovered) return;
    hovered = g;
    onHover(g);
  };
  element.addEventListener("pointermove", (event) => hover(rowAt(event)?.group ?? null));
  element.addEventListener("pointerleave", () => hover(null));
  element.addEventListener("keydown", (event) => {
    const at = indexOf(chosen);
    const row = rows[at] as TreeRow | undefined;
    const page = Math.max(1, Math.floor(element.clientHeight / ROW_HEIGHT) - 1);
    const keys: Record<string, () => void> = {
      ArrowDown: () => choose(at + 1), ArrowUp: () => choose(Math.max(0, at - 1)), Home: () => choose(0), End: () => choose(rows.length - 1),
      PageDown: () => choose(at + page), PageUp: () => choose(at - page),
      ArrowRight: () => {
        if (row?.hasChildren && !row.isOpen) onToggle(row.group, true);
        else if (row?.hasChildren) choose(at + 1);
      },
      ArrowLeft: () => {
        if (!row) return;
        if (row.hasChildren && row.isOpen) return onToggle(row.group, false);
        const visible = new Set(rows.map(({ group }) => group));
        const parent = [...parentsOf(row.group)].find((g) => visible.has(g));
        if (parent) onChoose(parent);
      },
    };
    if (!keys[event.key] || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    keys[event.key]();
  });
  if (typeof ResizeObserver === "function") new ResizeObserver(draw).observe(element);

  return {
    element,
    update(next, nextChosen) {
      rows = next;
      chosen = nextChosen;
      draw();
    },
    scrollTo(g) {
      const index = indexOf(g);
      if (index < 0) return;
      reveal(index);
      draw();
    },
    focus: () => element.focus({ preventScroll: true }),
  };
};
