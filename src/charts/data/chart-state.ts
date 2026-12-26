import { mutableStateOf } from "../../runtime/state.ts";
import { structuralEqualityPolicy } from "../../runtime/state-policy.ts";
import { rememberSaveable } from "../../saveable/remember-saveable.ts";
import { ADOPT, type Saver } from "../../saveable/saver.ts";

/** What is under the pointer, or where the keyboard is. */
export interface ChartTarget {
  /** The `id` of a series, or of a slice. null for a whole category. */
  series: string | null;
  /** The number of the category or point. null for a whole series, as when the pointer is on the legend. */
  index: number | null;
}

/** What is highlighted and what is hidden. Create it with rememberChartState(). Two charts with the same state move together. */
export class ChartState {
  private readonly target = mutableStateOf<ChartTarget | null>(null, structuralEqualityPolicy());
  private readonly off = mutableStateOf<ReadonlySet<string>>(new Set());
  private saved: string[] | null = null;

  constructor(hidden: readonly string[] = []) { this.off.value = new Set(hidden); }

  get active(): ChartTarget | null { return this.target.value; }
  highlight(target: ChartTarget | null): void { this.target.value = target; }
  clear(): void { this.target.value = null; }

  /** Ids of the series, or slices, that are not shown. */
  get hidden(): string[] { return [...this.off.value]; }
  isHidden(id: string): boolean { return this.off.value.has(id); }
  hide(...ids: string[]): void {
    this.off.value = new Set([...this.off.value, ...ids]);
    if (this.active?.series && ids.includes(this.active.series)) this.clear();
  }
  show(...ids: string[]): void { this.off.value = new Set(this.hidden.filter((id) => !ids.includes(id))); }
  toggle(id: string): void {
    if (this.isHidden(id)) this.show(id);
    else this.hide(id);
  }

  /** Internal, for the saver. */
  static restored(hidden: string[]): ChartState {
    const state = new ChartState(hidden);
    state.saved = hidden;
    return state;
  }
  [ADOPT](restored: ChartState): void { if (restored.saved) this.off.value = new Set(restored.saved); }
}

const saver: Saver<ChartState, string[]> = { save: (state) => state.hidden, restore: (saved) => ChartState.restored(saved) };

export interface ChartStateOptions {
  /** Ids of series that are hidden at first. */
  initiallyHidden?: readonly string[];
}
/** What is hidden comes back with the back button and after a reload. */
export const rememberChartState = ({ initiallyHidden }: ChartStateOptions = {}): ChartState => rememberSaveable(() => new ChartState(initiallyHidden), { saver });
