import { plainText } from "../overlay/search-text.ts";
import type { TreeRow } from "./tree-node.ts";

/** What a key does. `extend` chooses everything on the way there. */
export type TreeAction =
  | { kind: "go"; to: number; extend: boolean }
  | { kind: "expand" | "collapse" | "expandSiblings" | "press" | "toggle" | "selectAll" | "rename" | "cut" | "paste" };

const PAGE = 10;
/** ms after which typing starts over. */
const PAUSE = 700;

/** Remembers the letters of a name while they are typed one after the other. */
export class TypeAhead {
  private typed = "";
  private last = 0;

  get isActive(): boolean { return this.typed !== "" && performance.now() - this.last < PAUSE; }

  /** The next name that starts with what was typed, after the current one. The same letter again goes from one to the next. */
  find(letter: string, labels: readonly string[], from: number): number {
    if (!this.isActive) this.typed = "";
    this.typed += plainText(letter);
    this.last = performance.now();
    const isRepeated = [...this.typed].every((c) => c === this.typed[0]);
    const search = isRepeated ? this.typed[0] : this.typed;
    // While a word gets longer, the current one may still be it.
    const start = isRepeated ? from + 1 : from;
    for (let i = 0; i < labels.length; i++) {
      const at = (start + i) % labels.length;
      if (plainText(labels[at]).startsWith(search)) return at;
    }
    return -1;
  }
}

interface KeyContext {
  rows: readonly TreeRow<unknown>[];
  at: number;
  isMirrored: boolean;
  typeAhead: TypeAhead;
}
type Key = Pick<KeyboardEvent, "key" | "ctrlKey" | "metaKey" | "altKey" | "shiftKey">;

/** The keys of the ARIA tree pattern. null when the key means nothing here. */
export const actionOf = (e: Key, { rows, at, isMirrored, typeAhead }: KeyContext): TreeAction | null => {
  const row = rows[at];
  const last = rows.length - 1;
  if (!row || e.altKey) return null;
  const go = (to: number): TreeAction => ({ kind: "go", to: Math.max(0, Math.min(last, to)), extend: e.shiftKey });
  const isCommand = e.ctrlKey || e.metaKey;
  if (isCommand) {
    const letter = e.key.toLowerCase();
    if (letter === "a") return { kind: "selectAll" };
    if (letter === "x") return { kind: "cut" };
    if (letter === "v") return { kind: "paste" };
    if (e.key === " ") return { kind: "toggle" };
    if (!e.ctrlKey || !e.shiftKey || (e.key !== "Home" && e.key !== "End")) return null;
  }
  const [inward, outward] = isMirrored ? ["ArrowLeft", "ArrowRight"] : ["ArrowRight", "ArrowLeft"];
  if (e.key === inward) return !row.isBranch ? null : row.isExpanded ? (rows[at + 1]?.parent === row ? { ...go(at + 1), extend: false } as TreeAction : null) : { kind: "expand" };
  if (e.key === outward) return row.isExpanded ? { kind: "collapse" } : row.parent ? { ...go(rows.indexOf(row.parent)), extend: false } as TreeAction : null;
  if (e.key === " ") return typeAhead.isActive ? find(" ") : { kind: "toggle" };
  const fixed: Record<string, TreeAction> = {
    ArrowDown: go(at + 1), ArrowUp: go(at - 1), Home: go(0), End: go(last), PageDown: go(at + PAGE), PageUp: go(at - PAGE), Enter: { kind: "press" }, F2: { kind: "rename" }, "*": { kind: "expandSiblings" },
  };
  if (fixed[e.key]) return fixed[e.key];
  return [...e.key].length === 1 ? find(e.key) : null;

  function find(letter: string): TreeAction | null {
    const to = typeAhead.find(letter, rows.map(({ node }) => node.label), at);
    return to < 0 ? null : { kind: "go", to, extend: false };
  }
};
