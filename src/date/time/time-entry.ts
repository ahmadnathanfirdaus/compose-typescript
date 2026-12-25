import type { ElementRef } from "../../host/types.ts";
import { flushSync } from "../../runtime/composer.ts";
import { mutableStateOf, type State } from "../../runtime/state.ts";
import type { TimeLimits } from "../date-limits.ts";
import { timePartsOf, type LocalTime } from "../local-time.ts";
import { fitTime, fromHour12, roundMinute, stepHour, stepMinute, typePart, type TimePart } from "./time-math.ts";

export interface TimeEntryOptions extends TimeLimits {
  value: LocalTime | null;
  onValueChange: (value: LocalTime | null) => void;
  isHour12: boolean;
}
interface Parts {
  hour: number | null;
  minute: number | null;
  /** Kept while there is no hour yet. */
  isPm: boolean;
}

/** A time that is filled in part by part. It only has a value once both the hour and the minute are known. */
export class TimeEntry {
  /** The part the dial shows. */
  readonly part = mutableStateOf<TimePart>("hour");
  readonly inputs: Record<TimePart, ElementRef<HTMLInputElement>> = { hour: { current: null }, minute: { current: null } };
  private readonly partial = mutableStateOf<Parts>({ hour: null, minute: null, isPm: false });
  private readonly typing = mutableStateOf<{ part: TimePart; text: string } | null>(null);

  constructor(private readonly latest: State<TimeEntryOptions>) {}

  get parts(): Parts {
    const { value } = this.latest.value;
    if (!value) return this.partial.value;
    const { hour, minute } = timePartsOf(value);
    return { hour, minute, isPm: hour >= 12 };
  }
  /** Digits that are still being typed, or null. */
  typed(part: TimePart): string | null {
    return this.typing.value?.part === part ? this.typing.value.text : null;
  }

  private update(change: Partial<Parts>): void {
    const { value, onValueChange, ...limits } = this.latest.value;
    const next = { ...this.parts, ...change };
    if (next.hour !== null) next.isPm = next.hour >= 12;
    this.partial.value = next;
    const time = next.hour === null || next.minute === null ? null : fitTime(next.hour, next.minute, limits);
    if (time !== value) onValueChange(time);
  }
  set(part: TimePart, n: number | null): void { this.update({ [part]: n }); }
  setPm(isPm: boolean): void {
    const { hour } = this.parts;
    this.update(hour === null ? { isPm } : { hour: fromHour12(hour, isPm) });
  }

  readonly type = (part: TimePart, digits: string): void => {
    const { isHour12 } = this.latest.value;
    const { text, done } = typePart(digits, part, isHour12);
    this.typing.value = { part, text };
    if (!text) this.set(part, null);
    if (done === null) return;
    this.finish();
    if (part === "hour") {
      flushSync();
      this.inputs.minute.current?.focus();
    }
  };
  /** When another part gets the focus. */
  readonly finish = (): void => {
    const typing = this.typing.value;
    if (!typing) return;
    this.typing.value = null;
    if (!typing.text) return;
    const n = Number(typing.text);
    const { isHour12, minuteStep = 1 } = this.latest.value;
    if (typing.part === "minute") this.set("minute", roundMinute(n, minuteStep));
    else this.set("hour", isHour12 ? fromHour12(n, this.parts.isPm) : n);
  };
  /** When the whole picker loses the focus: "7" alone means seven o'clock. */
  readonly leave = (): void => {
    this.finish();
    const { hour, minute } = this.parts;
    if (hour !== null && minute === null) this.set("minute", 0);
  };

  step(part: TimePart, direction: number): void {
    this.finish();
    const { hour, minute } = this.parts;
    const { min, minuteStep = 1 } = this.latest.value;
    // The first press only fills it in, with noon or the earliest time.
    const first = min ? timePartsOf(min) : { hour: 12, minute: 0 };
    if (part === "hour") this.set("hour", hour === null ? first.hour : stepHour(hour, direction));
    else this.set("minute", minute === null ? roundMinute(first.minute, minuteStep) : stepMinute(minute, direction, minuteStep));
  }

  readonly onKey = (part: TimePart, e: KeyboardEvent): boolean => {
    if (e.ctrlKey || e.altKey || e.metaKey) return false;
    const { minuteStep = 1 } = this.latest.value;
    const far = part === "hour" ? 3 : Math.max(1, Math.round(10 / minuteStep));
    const steps: Record<string, number> = { ArrowUp: 1, ArrowDown: -1, PageUp: far, PageDown: -far };
    if (Object.hasOwn(steps, e.key)) this.step(part, steps[e.key]);
    else if (part === "hour" && (e.key === ":" || e.key === ".")) this.inputs.minute.current?.focus();
    else if (part === "minute" && e.key === "Backspace" && !(e.currentTarget as HTMLInputElement).value) this.inputs.hour.current?.focus();
    else return false;
    return true;
  };
}
