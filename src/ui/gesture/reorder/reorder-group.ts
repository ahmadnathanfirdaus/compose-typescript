import { nearestInDirection, type ArrowDirection } from "../drag/direction.ts";
import { boundsOf } from "../../../animation/shared/geometry.ts";
import { remember, rememberUpdatedState } from "../../../runtime/remember.ts";
import type { State } from "../../../runtime/state.ts";
import type { PointerOffset } from "../../../style/modifier/pointer-input.ts";
import type { ReorderController } from "./reorder-controller.ts";

export type ListId = string | number;
export interface ReorderTransfer<T> {
  item: T;
  from: { list: ListId; index: number };
  to: { list: ListId; index: number };
}
interface Ends<T> {
  item: T;
  from: { list: ReorderController<T>; index: number };
  to: { list: ReorderController<T>; index: number };
}

/** Lists that items can move between. Create it with rememberReorderGroup(). */
export class ReorderGroup<T> {
  private readonly lists = new Map<ReorderController<T>, ListId>();
  constructor(private readonly onTransfer: State<(transfer: ReorderTransfer<T>) => void>) {}

  /** Internal, like everything below. */
  add(list: ReorderController<T>, id: ListId): () => void {
    this.lists.set(list, id);
    return () => void this.lists.delete(list);
  }
  get all(): ReorderController<T>[] { return [...this.lists.keys()]; }
  listAt({ x, y }: PointerOffset): ReorderController<T> | undefined {
    return [...this.lists.keys()].find(({ container }) => {
      const box = container.current?.getBoundingClientRect();
      return box && x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
    });
  }
  listBeside(list: ReorderController<T>, direction: ArrowDirection): ReorderController<T> | undefined {
    const others = [...this.lists.keys()].filter((other) => other !== list && other.container.current);
    if (!list.container.current) return undefined;
    return others[nearestInDirection(boundsOf(list.container.current), others.map((other) => boundsOf(other.container.current!)), direction)];
  }
  transfer({ item, from, to }: Ends<T>): void {
    const [source, target] = [this.lists.get(from.list), this.lists.get(to.list)];
    if (source === undefined || target === undefined) return;
    this.onTransfer.value({ item, from: { list: source, index: from.index }, to: { list: target, index: to.index } });
  }
}

/**
 * For two or more lists that exchange items. Give every list the group and its own `listId`:
 *
 *   const board = rememberReorderGroup<Task>(({ item, from, to }) => vm.move(item, from, to));
 */
export const rememberReorderGroup = <T>(onTransfer: (transfer: ReorderTransfer<T>) => void): ReorderGroup<T> => {
  const latest = rememberUpdatedState(onTransfer);
  return remember(() => new ReorderGroup<T>(latest));
};
