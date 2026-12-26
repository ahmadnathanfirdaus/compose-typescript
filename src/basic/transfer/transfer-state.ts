import type { ToggleableState } from "../../style/modifier/selection.ts";
import { toggleableStateOf } from "../choice/checkbox.ts";
import type { OptionId, Reader } from "../overlay/option-source.ts";

export type TransferSide = "available" | "chosen";

/** Texts for people. Everything but the names of the two lists is in English by default. */
export interface TransferLabels {
  /** Name of the list to choose from, e.g. "All countries". */
  available: string;
  /** Name of the list of what was chosen, e.g. "Countries of the trip". */
  chosen: string;
  /** Name of a button. `to` is the name of a list. */
  move?: (to: string, all: boolean) => string;
  /** Read aloud after something has moved. */
  moved?: (count: number, to: string) => string;
}

/** What one of the two lists has to say, for a heading with a number or with a checkbox for all. */
export interface TransferColumn {
  label: string;
  count: number;
  checkedCount: number;
  /** For a BasicTriStateCheckbox over the list. */
  allChecked: ToggleableState;
  checkAll: (checked: boolean) => void;
}
export type TransferState = Record<TransferSide, TransferColumn>;

export const otherSide = (side: TransferSide): TransferSide => (side === "available" ? "chosen" : "available");

/** Both lists as they are now, and what can be done with them. */
export class TransferModel<T, Id extends OptionId> {
  readonly lists: Record<TransferSide, readonly T[]>;

  constructor(
    options: readonly T[], private readonly value: readonly Id[], private readonly checked: ReadonlySet<Id>, readonly reader: Reader<T, Id>, private readonly isEnabled: boolean,
  ) {
    const byId = new Map(options.map((option) => [reader.optionId(option), option]));
    const chosen = new Set(value);
    this.lists = {
      available: options.filter((option) => !chosen.has(reader.optionId(option))),
      // In the order in which they were chosen. An id that is not known is kept, but there is nothing to show for it.
      chosen: value.flatMap((id) => (byId.has(id) ? [byId.get(id)!] : [])),
    };
  }

  canCheck(option: T): boolean { return this.isEnabled && this.reader.optionEnabled(option); }
  isChecked(option: T): boolean { return this.checked.has(this.reader.optionId(option)); }
  checkedIn(side: TransferSide): T[] { return this.lists[side].filter((option) => this.isChecked(option)); }
  /** What a button would move to the other list. */
  movable(from: TransferSide, all: boolean): T[] {
    return (all ? this.lists[from] : this.checkedIn(from)).filter((option) => this.canCheck(option));
  }

  /** The chosen ids after a move. */
  after(from: TransferSide, options: readonly T[]): Id[] {
    const moved = options.map(this.reader.optionId);
    return from === "available" ? [...this.value, ...moved] : this.value.filter((id) => !moved.includes(id));
  }

  column(side: TransferSide, label: string, check: (options: readonly T[], checked: boolean) => void): TransferColumn {
    const usable = this.lists[side].filter((option) => this.canCheck(option));
    return {
      label, count: this.lists[side].length, checkedCount: this.checkedIn(side).length,
      allChecked: toggleableStateOf(usable.map((option) => this.isChecked(option))),
      checkAll: (checked) => check(usable, checked),
    };
  }
}
