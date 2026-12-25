import { mutableStateOf } from "../runtime/state.ts";
import { structuralEqualityPolicy } from "../runtime/state-policy.ts";
import { rememberSaveable } from "../saveable/remember-saveable.ts";
import { ADOPT, mapSaver } from "../saveable/saver.ts";
import { EMPTY_RANGE, type DateRange } from "./date-range.ts";
import { startOfMonth, type LocalDate } from "./local-date.ts";
import type { LocalTime } from "./local-time.ts";

/** Which month a calendar shows. null follows the chosen date, and today when there is none. */
export class DisplayedMonth {
  private readonly month = mutableStateOf<LocalDate | null>(null);

  constructor(initial?: LocalDate | null) {
    this.displayedMonth = initial ?? null;
  }
  /** Any day of the month will do. It reads back as the first one. */
  get displayedMonth(): LocalDate | null { return this.month.value; }
  set displayedMonth(date: LocalDate | null) { this.month.value = date && startOfMonth(date); }
}

export interface DatePickerStateOptions {
  initialDate?: LocalDate | null;
  /** The month to begin with when no date is chosen. The default is this month. */
  initialMonth?: LocalDate;
}
export class DatePickerState extends DisplayedMonth {
  private readonly selected = mutableStateOf<LocalDate | null>(null);

  constructor({ initialDate = null, initialMonth }: DatePickerStateOptions = {}) {
    super(initialMonth);
    this.selected.value = initialDate;
  }
  get selectedDate(): LocalDate | null { return this.selected.value; }
  /** From code. The calendar also goes to that month, while a click leaves it where it is. */
  set selectedDate(date: LocalDate | null) {
    this.selected.value = date;
    if (date) this.displayedMonth = date;
  }
  /** What a click does. */
  select(date: LocalDate | null): void { this.selected.value = date; }

  [ADOPT](saved: DatePickerState): void {
    this.selected.value = saved.selectedDate;
    this.displayedMonth = saved.displayedMonth;
  }
}

export interface DateRangePickerStateOptions {
  initialRange?: DateRange;
  initialMonth?: LocalDate;
}
export class DateRangePickerState extends DisplayedMonth {
  private readonly selected = mutableStateOf<DateRange>(EMPTY_RANGE, structuralEqualityPolicy());

  constructor({ initialRange = EMPTY_RANGE, initialMonth }: DateRangePickerStateOptions = {}) {
    super(initialMonth);
    this.selected.value = initialRange;
  }
  get selectedRange(): DateRange { return this.selected.value; }
  set selectedRange(range: DateRange) {
    this.selected.value = range;
    if (range.start) this.displayedMonth = range.start;
  }
  select(range: DateRange): void { this.selected.value = range; }

  [ADOPT](saved: DateRangePickerState): void {
    this.selected.value = saved.selectedRange;
    this.displayedMonth = saved.displayedMonth;
  }
}

export class TimePickerState {
  private readonly selected = mutableStateOf<LocalTime | null>(null);

  constructor(initialTime: LocalTime | null = null) { this.selected.value = initialTime; }
  get selectedTime(): LocalTime | null { return this.selected.value; }
  set selectedTime(time: LocalTime | null) { this.selected.value = time; }

  [ADOPT](saved: TimePickerState): void { this.selected.value = saved.selectedTime; }
}

const dateSaver = mapSaver<DatePickerState, { date: LocalDate | null; month: LocalDate | null }>({
  save: (s) => ({ date: s.selectedDate, month: s.displayedMonth }),
  restore: ({ date, month }) => new DatePickerState({ initialDate: date, initialMonth: month ?? undefined }),
});
const rangeSaver = mapSaver<DateRangePickerState, { range: DateRange; month: LocalDate | null }>({
  save: (s) => ({ range: { ...s.selectedRange }, month: s.displayedMonth }),
  restore: ({ range, month }) => new DateRangePickerState({ initialRange: range, initialMonth: month ?? undefined }),
});
const timeSaver = mapSaver<TimePickerState, { time: LocalTime | null }>({
  save: (s) => ({ time: s.selectedTime }),
  restore: ({ time }) => new TimePickerState(time),
});

/** The chosen date and the month on screen. Both come back after a reload. */
export const rememberDatePickerState = (options?: DatePickerStateOptions): DatePickerState =>
  rememberSaveable(() => new DatePickerState(options), { saver: dateSaver });
export const rememberDateRangePickerState = (options?: DateRangePickerStateOptions): DateRangePickerState =>
  rememberSaveable(() => new DateRangePickerState(options), { saver: rangeSaver });
export const rememberTimePickerState = (initialTime?: LocalTime | null): TimePickerState =>
  rememberSaveable(() => new TimePickerState(initialTime), { saver: timeSaver });
