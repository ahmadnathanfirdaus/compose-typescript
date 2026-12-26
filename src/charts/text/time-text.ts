import { formatDate, formatDateTime, formatTime, type DateFormat } from "../../date/format-date.ts";
import { datePartsOf, isLocalDate, type LocalDate } from "../../date/local-date.ts";
import { dateOf, isLocalDateTime, timeOf, type LocalDateTime } from "../../date/local-date-time.ts";
import { minutesOf, timeStepFor, type ChartTime } from "../scale/time-scale.ts";

export const isChartTime = (value: unknown): value is ChartTime => isLocalDate(value) || isLocalDateTime(value);

/** A day or a time, whole. */
export const timeText = (value: ChartTime, locale: string, format: DateFormat = "medium"): string =>
  isLocalDateTime(value) ? formatDateTime(value, locale, { date: format }) : formatDate(value as LocalDate, locale, format);

/** Labels of a time axis: only what changes from one to the next, and the larger unit where it begins, such as the year in January. */
export const timeTexts = (values: readonly ChartTime[], locale: string, format?: DateFormat): string[] => {
  if (format) return values.map((value) => timeText(value, locale, format));
  if (values.length < 2) return values.map((value) => timeText(value, locale));
  const distance = Math.min(...values.slice(1).map((value, i) => minutesOf(value) - minutesOf(values[i])));
  // A little less, because not every half year has the same number of days.
  const { unit } = timeStepFor(distance * 0.97, 1);
  const days = values.map((value) => (isLocalDateTime(value) ? dateOf(value) : (value as LocalDate)));
  const isOneYear = new Set(days.map((day) => datePartsOf(day).year)).size === 1;
  return values.map((value, i) => {
    const { month } = datePartsOf(days[i]);
    if (unit === "minute" && isLocalDateTime(value) && timeOf(value as LocalDateTime) !== "00:00") return formatTime(timeOf(value), locale);
    if (unit === "year" || (unit === "month" && month === 1 && !isOneYear)) return formatDate(days[i], locale, { year: "numeric" });
    return formatDate(days[i], locale, unit === "month" ? { month: "short" } : { month: "short", day: "numeric" });
  });
};
