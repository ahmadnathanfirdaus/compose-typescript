import { Column, key, Modifier } from "../../framework.ts";
import { FormValue } from "../../building-blocks/index.ts";
import { rememberDateRangeSelection, type DateRangeSelection, type DateRangeSelectionOptions } from "../../date/index.ts";
import { Chip } from "../chip/index.ts";
import { Calendar, type CalendarBasics } from "./calendar.ts";

export interface DateRangeOptions extends Pick<DateRangeSelectionOptions, "presets" | "allowGaps"> {
  /** How many months are next to each other. Below 768px there is always one. Default: 2 */
  calendars?: 1 | 2;
}
export interface DateRangeCalendarProps extends Omit<CalendarBasics, "today">, Omit<DateRangeSelectionOptions, "labels">, DateRangeOptions {
  /** Names for the two dates in a form. */
  startName?: string;
  /** The same for the last day. */
  endName?: string;
}

/** Internal: the presets, and the calendar for a selection that is known already. */
export const RangeView = (p: Omit<CalendarBasics, "today"> & Pick<DateRangeOptions, "calendars">, selection: DateRangeSelection): void => {
  const { calendars = 2, modifier, ...rest } = p;
  Column({ modifier: Modifier.css({ width: calendars > 1 ? "640px" : "320px", "max-width": "100%" }).overrideWith(modifier) }, () => {
    if (selection.presets.length) {
      const row = Modifier.css({ display: "flex", "flex-direction": "row", "flex-wrap": "wrap", gap: "8px", padding: "16px 24px 0" }).attrs({ role: "group", "aria-label": p.contentDescription });
      Column({ modifier: row }, () => {
        for (const { label, isChosen, enabled, onClick } of selection.presets) {
          key(label, () => Chip({ label, enabled: enabled && p.enabled !== false, onClick, color: isChosen ? "primary" : "default", modifier: Modifier.attr("aria-pressed", String(isChosen)) }));
        }
      });
    }
    Calendar({ ...rest, months: calendars, today: selection.today, selection });
  });
};

/**
 * A calendar for a first and a last day:
 *
 *   DateRangeCalendar({ contentDescription: "Stay", value: stay.value, onValueChange: (range) => { stay.value = range; } });
 *
 * After the first press `end` is null. `presets` are buttons above the days, for ranges that people choose often.
 */
export const DateRangeCalendar = (p: DateRangeCalendarProps): void => {
  const { state, value, onValueChange, presets, allowGaps, today, startName, endName, ...rest } = p;
  const { min, max, isSelectable, timeZone } = p;
  const selection = rememberDateRangeSelection({ state, value, onValueChange, presets, allowGaps, min, max, isSelectable, timeZone, today });
  RangeView(rest, selection);
  FormValue(startName, selection.range.start);
  FormValue(endName, selection.range.end);
};
