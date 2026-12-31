import type { ElementRef } from "../../host/types.ts";
import { flushSync } from "../../runtime/composer.ts";
import { mutableStateOf, type State } from "../../runtime/state.ts";
import { screenFrom } from "../../style/breakpoints.ts";
import { coerceDateIn, datePartsOf, localDate, plusMonths, startOfMonth, type LocalDate, type Weekday } from "../local-date.ts";
import type { DisplayedMonth } from "../picker-state.ts";
import { moveByKey } from "./calendar-math.ts";

export type CalendarView = "days" | "years" | "months";

/** What the controller needs to know about the calendar as it is on screen. */
export interface CalendarSnapshot {
  display: DisplayedMonth;
  /** The first month on screen. null until the clock can be read. */
  month: LocalDate | null;
  monthCount: 1 | 2;
  min: LocalDate;
  max: LocalDate;
  firstDay: Weekday;
  enabled: boolean;
  onPick: (date: LocalDate) => void;
  /** The name above the days, for one month that is seen or for two. */
  titleOf: (month: LocalDate, months: 1 | 2) => string;
}

export class CalendarController {
  readonly root: ElementRef = { current: null };
  readonly view = mutableStateOf<CalendarView>("days");
  /** The day the arrow keys are on. */
  readonly focused = mutableStateOf<LocalDate | null>(null);
  readonly hovered = mutableStateOf<LocalDate | null>(null);
  /** Chosen in the list of years, while the month is still to come. */
  readonly year = mutableStateOf<number | null>(null);
  /** The month to read aloud, once someone went to another one. */
  readonly announcement = mutableStateOf("");
  /** Where the month that is shown came from, for a design system that lets it slide in. null when it did not take the place of another one. */
  readonly cameFrom = mutableStateOf<"next" | "previous" | null>(null);

  constructor(private readonly latest: State<CalendarSnapshot>) {}

  /** On narrow screens CSS hides the second month. */
  private get shownMonths(): number {
    return this.latest.value.monthCount === 2 && globalThis.matchMedia?.(screenFrom("md")).matches ? 2 : 1;
  }

  /** `says` is for the buttons, which keep the focus. Everybody else goes to a day, and that is read with its month. */
  private show(first: LocalDate, says = false): void {
    const { display, min, max, month, titleOf } = this.latest.value;
    const next = startOfMonth(coerceDateIn(first, startOfMonth(min), max));
    if (next === month) return;
    this.cameFrom.value = !month || this.view.value !== "days" ? null : next > month ? "next" : "previous";
    display.displayedMonth = next;
    this.announcement.value = says ? titleOf(next, this.shownMonths === 2 ? 2 : 1) : "";
  }

  /** From the buttons above the calendar. */
  readonly go = (months: number): void => {
    const { month } = this.latest.value;
    if (!month) return;
    this.focused.value = null;
    this.show(plusMonths(month, months), true);
  };

  private focusDay(date: LocalDate): void {
    const { month } = this.latest.value;
    const target = startOfMonth(date);
    if (month && target < month) this.show(target);
    else if (month && target > plusMonths(month, this.shownMonths - 1)) this.show(plusMonths(target, 1 - this.shownMonths));
    this.focused.value = date;
    this.focusAfterUpdate(`td[data-date="${date}"]:not([data-outside])`);
  }
  private focusAfterUpdate(selector: string): void {
    flushSync();
    this.root.current?.querySelector<HTMLElement>(selector)?.focus();
  }

  private pick(cell: HTMLElement): void {
    const { enabled, onPick } = this.latest.value;
    if (!enabled || cell.getAttribute("aria-disabled") === "true") return;
    const date = cell.dataset.date as LocalDate;
    this.focused.value = date;
    onPick(date);
    // The days around the month are a way to get to the next one.
    if ("outside" in cell.dataset) this.focusDay(date);
  }

  private readonly cellOf = (e: Event): HTMLElement | null => (e.target as Element).closest<HTMLElement>("td[data-date]");
  /** One set of listeners for all days. */
  readonly tableEvents = {
    click: (e: Event) => {
      const cell = this.cellOf(e);
      if (cell) this.pick(cell);
    },
    keydown: (e: KeyboardEvent) => {
      const cell = this.cellOf(e);
      if (!cell || e.defaultPrevented) return;
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        if (!e.repeat) this.pick(cell);
        return;
      }
      const { firstDay, min, max } = this.latest.value;
      const to = moveByKey(cell.dataset.date as LocalDate, e, { firstDay, rtl: getComputedStyle(cell).direction === "rtl" });
      if (!to) return;
      e.preventDefault();
      this.focusDay(coerceDateIn(to, min, max));
    },
    pointerover: (e: PointerEvent) => {
      if (e.pointerType !== "touch") this.hovered.value = (this.cellOf(e)?.dataset.date as LocalDate | undefined) ?? null;
    },
    pointerleave: () => { this.hovered.value = null; },
  };

  readonly toggleYears = (): void => {
    const open = this.view.value === "days";
    this.view.value = open ? "years" : "days";
    this.cameFrom.value = null;
    this.year.value = null;
  };
  readonly pickYear = (year: number): void => {
    this.year.value = year;
    this.view.value = "months";
    this.focusAfterUpdate("[role=option][tabindex='0']");
  };
  readonly pickMonth = (month: number): void => {
    const { month: shown } = this.latest.value;
    const year = this.year.value ?? (shown ? datePartsOf(shown).year : null);
    if (!year) return;
    this.focused.value = null;
    this.show(localDate(year, month, 1));
    this.view.value = "days";
    this.focusAfterUpdate("td[tabindex='0']");
  };
}
