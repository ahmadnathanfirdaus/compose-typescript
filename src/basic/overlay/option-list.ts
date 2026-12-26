import type { OptionId, OptionSource, Reader } from "./option-source.ts";
import { plainText, wordsOf } from "./search-text.ts";

/** A line of the list: an option, or the name of a group. */
export type OptionRow<T, Id> = { group: string } | { option: T; id: Id; index: number };

/** The options in the order of the page. */
export interface OptionList<T, Id extends OptionId> {
  rows: readonly OptionRow<T, Id>[];
  options: readonly T[];
  ids: readonly Id[];
  /** Where an option is among the rows. */
  rowOf: ReadonlyMap<Id, number>;
}

/** Every option once, and groups in the order in which they first appear: more of a group can come with a later page. */
export const listOptions = <T, Id extends OptionId>(options: readonly T[], read: Reader<T, Id>): OptionList<T, Id> => {
  const groups = new Map<string | undefined, T[]>();
  const seen = new Set<Id>();
  for (const option of options) {
    const id = read.optionId(option);
    // Pages of a server overlap when something was added in the meantime.
    if (seen.has(id)) continue;
    seen.add(id);
    const name = read.optionGroup(option);
    const group = groups.get(name);
    if (group) group.push(option);
    else groups.set(name, [option]);
  }
  const rows: OptionRow<T, Id>[] = [];
  const inOrder: T[] = [];
  const ids: Id[] = [];
  const rowOf = new Map<Id, number>();
  for (const [group, members] of groups) {
    if (group !== undefined) rows.push({ group });
    for (const option of members) {
      const id = read.optionId(option);
      rowOf.set(id, rows.length);
      rows.push({ option, id, index: ids.length });
      inOrder.push(option);
      ids.push(id);
    }
  }
  return { rows, options: inOrder, ids, rowOf };
};

/** Reads the texts of thousands of options only once, and only when somebody types. */
export class OptionSearch<T, Id extends OptionId> {
  private texts: string[] | null = null;

  constructor(private readonly options: readonly T[]) {}

  find(query: string, filter: OptionSource<T>["filter"], read: Reader<T, Id>): readonly T[] {
    const { options } = this;
    if (filter === "none" || !query.trim()) return options;
    if (typeof filter === "function") return options.filter((option) => filter(option, query));
    const texts = (this.texts ??= options.map((option) => plainText(read.optionSearchText(option))));
    const words = wordsOf(query).map((word) => word.join(""));
    return options.filter((_, i) => words.every((word) => texts[i].includes(word)));
  }
}

export const isSameList = (a: readonly unknown[], b: readonly unknown[]): boolean => a.length === b.length && a.every((x, i) => Object.is(x, b[i]));
