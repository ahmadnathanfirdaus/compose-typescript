import { mutableStateOf, type State } from "../../../framework.ts";
import type { DateProblem } from "../../../date/index.ts";

export interface TypedTextOptions<T extends string> {
  value: T | null;
  /** Gets null when the field was emptied, and also for text that is not accepted. */
  onValueChange: (value: T | null) => void;
  read: (text: string) => { value: T; isComplete: boolean } | null;
  problemOf: (value: T) => DateProblem | null;
  onProblemChange?: (problem: DateProblem | null) => void;
}

interface Draft {
  text: string;
  /** The value that belongs to it. Once the app has another one, that is shown instead. */
  value: string | null;
  problem: DateProblem | null;
}

/**
 * Text that stands for a value. What was typed stays as it is until the field is left; then it is written the usual way,
 * or kept together with what is wrong with it.
 */
export class TypedText<T extends string> {
  private readonly state = mutableStateOf<Draft | null>(null);
  private reported: DateProblem | null = null;

  constructor(private readonly latest: State<TypedTextOptions<T>>) {}

  /** null when there is nothing special to show, so the value itself is shown. */
  get draft(): Draft | null {
    const draft = this.state.value;
    return draft && draft.value === this.latest.value.value ? draft : null;
  }

  readonly type = (text: string): void => {
    const { value, read, problemOf } = this.latest.value;
    const typed = read(text);
    const isDone = typed !== null && typed.isComplete && problemOf(typed.value) === null;
    // An error stays until it is solved, but a new one only comes when the field is left.
    const problem = isDone || !text.trim() ? null : this.draft?.problem ?? null;
    this.state.value = { text, value: isDone ? typed.value : value, problem };
    this.report(problem);
    if (isDone) this.change(typed.value);
  };

  /** When the field is left, and before Enter sends a form. */
  readonly commit = (): void => {
    const { draft } = this;
    if (!draft) return;
    const { read, problemOf } = this.latest.value;
    const isEmpty = !draft.text.trim();
    const typed = isEmpty ? null : read(draft.text);
    const problem = isEmpty ? null : typed ? problemOf(typed.value) : "unparsable";
    this.state.value = problem ? { text: draft.text, value: null, problem } : null;
    this.report(problem);
    this.change(problem || !typed ? null : typed.value);
  };

  /** After a choice in the picker, also when it is the date that was there before. */
  readonly clear = (): void => {
    this.state.value = null;
    this.report(null);
  };

  private change(next: T | null): void {
    const { value, onValueChange } = this.latest.value;
    if (next !== value) onValueChange(next);
  }
  private report(problem: DateProblem | null): void {
    if (problem === this.reported) return;
    this.reported = problem;
    this.latest.value.onProblemChange?.(problem);
  }
}
