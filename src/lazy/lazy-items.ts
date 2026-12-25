import type { Content } from "../runtime/composer.ts";
import type { LazyGridItemOptions, LazyGridItemsOptions, LazyItemKey, LazyListScope, LazySpan } from "./types.ts";

type ItemContent = (...args: any[]) => void;

/** Items added by one call. `indexed` ones are told their position. */
interface Block {
  start: number;
  count: number;
  values: readonly unknown[] | null;
  /** From item() or stickyHeader(): the content gets nothing. */
  isSingle: boolean;
  isIndexed: boolean;
  isHeader: boolean;
  content: ItemContent;
}

/** Everything in a lazy list, in the order of the page. With `reversed`, the item with index 0 is the last on the page. */
export class LazyItems {
  private places: Map<LazyItemKey, number> | null = null;

  constructor(
    private readonly blocks: readonly Block[],
    private readonly keys: readonly LazyItemKey[],
    private readonly types: readonly (LazyItemKey | undefined)[] | null,
    private readonly spans: readonly LazySpan[] | null,
    readonly reversed: boolean,
  ) {}

  get count(): number { return this.keys.length; }
  get hasSpans(): boolean { return this.spans !== null; }
  /** Between the index the app uses and the place on the page. Works both ways. */
  mirror(index: number): number { return this.reversed ? this.count - 1 - index : index; }

  keyAt(place: number): LazyItemKey { return this.keys[this.mirror(place)]; }
  typeAt(place: number): LazyItemKey | undefined { return this.types?.[this.mirror(place)]; }
  spanAt(place: number): LazySpan { return this.spans?.[this.mirror(place)] ?? 1; }
  placeOf(key: LazyItemKey): number | undefined {
    if (!this.places) {
      this.places = new Map();
      for (let place = 0; place < this.count; place++) this.places.set(this.keyAt(place), place);
    }
    return this.places.get(key);
  }

  isHeader(place: number): boolean { return this.blockAt(this.mirror(place)).isHeader; }
  /** Places of all sticky headers, in order. */
  headers(): number[] {
    return this.blocks.filter((b) => b.isHeader && b.count).map((b) => this.mirror(b.start)).sort((a, b) => a - b);
  }
  /** What to call for one item. Separate values, so an unchanged item can be skipped. */
  callAt(place: number): { content: ItemContent; args: unknown[] } {
    const index = this.mirror(place);
    const { start, values, isSingle, isIndexed, content } = this.blockAt(index);
    if (isSingle) return { content, args: [] };
    const at = index - start;
    const value = values ? values[at] : at;
    return { content, args: isIndexed ? [at, value] : [value] };
  }

  private blockAt(index: number): Block {
    let [low, high] = [0, this.blocks.length - 1];
    while (low < high) {
      const middle = (low + high + 1) >> 1;
      if (this.blocks[middle].start <= index) low = middle;
      else high = middle - 1;
    }
    return this.blocks[low];
  }
}

/** Keys that nobody gave. They cannot be equal to one from the app. */
const positionKey = (index: number): string => `\u0000${index}`;

/** Runs the content of a lazy list and collects what it describes. */
export const collectItems = (describe: (scope: LazyListScope) => void, reversed = false): LazyItems => {
  const blocks: Block[] = [];
  const keys: LazyItemKey[] = [];
  const types: (LazyItemKey | undefined)[] = [];
  const spans: LazySpan[] = [];
  let [hasTypes, hasSpans] = [false, false];

  const push = (key: LazyItemKey | undefined, type: LazyItemKey | undefined, span: LazySpan | undefined) => {
    hasTypes ||= type !== undefined;
    hasSpans ||= span !== undefined && span !== 1;
    types.push(type);
    spans.push(span ?? 1);
    keys.push(key ?? positionKey(keys.length));
  };
  const addOne = (args: [Content] | [LazyGridItemOptions, Content], isHeader: boolean) => {
    const [options, content] = args.length === 1 ? [{} as LazyGridItemOptions, args[0]] : args;
    blocks.push({ start: keys.length, count: 1, values: null, isSingle: true, isIndexed: false, isHeader, content });
    push(options.key, options.contentType, options.span);
  };
  const addMany = (items: number | readonly unknown[], rest: [ItemContent] | [LazyGridItemsOptions<any>, ItemContent], isIndexed: boolean) => {
    const [options, content] = rest.length === 1 ? [{} as LazyGridItemsOptions<any>, rest[0]] : rest;
    // A copy, because a state list keeps its identity when it changes.
    const values = typeof items === "number" ? null : [...items];
    const count = values ? values.length : (items as number);
    if (!count) return;
    blocks.push({ start: keys.length, count, values, isSingle: false, isIndexed, isHeader: false, content });
    for (let i = 0; i < count; i++) {
      const value = values ? values[i] : i;
      push(options.key?.(value, i), options.contentType?.(value, i), options.span?.(value, i));
    }
  };

  describe({
    item: (...args: any[]) => addOne(args as [Content], false),
    stickyHeader: (...args: any[]) => addOne(args as [Content], true),
    items: (items: number | readonly unknown[], ...rest: any[]) => addMany(items, rest as [ItemContent], false),
    itemsIndexed: (items: readonly unknown[], ...rest: any[]) => addMany(items, rest as [ItemContent], true),
  } as LazyListScope);

  if (import.meta.env.DEV && new Set(keys).size !== keys.length) {
    const twice = keys.find((key, i) => keys.indexOf(key) !== i);
    throw new Error(`Lazy list: the key "${twice}" is used twice. Every item needs a key of its own.`);
  }
  return new LazyItems(blocks, keys, hasTypes ? types : null, hasSpans ? spans : null, reversed);
};
