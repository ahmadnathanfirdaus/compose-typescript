---
title: Dates and times
description: Days, times, and moments are three different things. Keeping them apart avoids most mistakes with dates.
---
These functions come from `compose-typescript/date`.

## Three kinds

| Type | Example | For |
|---|---|---|
| `LocalDate` | `"2026-12-26"` | birthdays, deadlines, days off |
| `LocalTime` | `"19:30"` | opening hours |
| `LocalDateTime` | `"2026-12-26T19:30"` | an event, together with a time zone that is stored next to it |

All three are plain texts. They go through JSON as they are, they can be state, and `a < b` compares them.

A JavaScript `Date` is a moment. Which day that is depends on where you are. A birthday that is stored as a `Date` is one day early for people in another time zone.

## Calculate

```ts
import { datesIn, dayOfWeek, daysBetween, plusDays, plusMonths, yearsBetween } from "compose-typescript/date";

plusDays("2026-12-26", 7); // "2027-01-02"
plusMonths("2026-01-31", 1); // "2026-02-28", the last day of a shorter month
daysBetween("2026-12-26", "2027-01-01"); // 6
yearsBetween("2000-02-29", "2026-02-28"); // 25, one day before the birthday
dayOfWeek("2026-12-26"); // 6, because Monday is 1
datesIn({ start: "2026-12-30", end: "2027-01-01" }); // three days
```

## Write and read

```ts
import { formatDate, formatDateRange, formatTime, parseDate } from "compose-typescript/date";

formatDate("2026-12-26", "en"); // in the way of the language
formatDateRange({ start: "2026-12-26", end: "2026-12-28" }, "en");
formatTime("19:30", "en"); // 7:30 PM
parseDate("26/12/2026", "id"); // "2026-12-26"
parseDate("12/26/2026", "en-US"); // "2026-12-26"
```

`parseDate()` reads what people type, in the order of their language. `null` means that it is not a date.

## Moments

An event at 19:30 in Jakarta is one moment for the whole world. `toInstant()` finds it, and needs the time zone for that.

```ts
import { localDateTimeAt, toInstant } from "compose-typescript/date";

const start = toInstant("2026-12-26T19:30", "Asia/Jakarta"); // a Date
localDateTimeAt(start, "Europe/Berlin"); // "2026-12-26T13:30"
```

When the clocks change, some times exist twice and some not at all. `possibleInstants()` tells which case it is, and `DateTimePickerField` refuses a time that does not exist.

For an event in the future, store the local time and the zone. Countries change their rules, and people come at the time on the poster.

## Today

The page may have been built yesterday, so today is not known while it is exported. `rememberToday()` gives `null` first and the date once the page runs, also after midnight. Leave room for what depends on it.

```ts
const Deadline = (day: LocalDate) => {
  const today = rememberToday();
  Text(today.value ? `${daysBetween(today.value, day)} days left` : formatDate(day, "en"));
};
```

## Pickers

The [fields and calendars](ui:/components/date-picker) and the [clock](ui:/components/time-picker) belong to Compose UI. For a look of your own, take the [Basic ones](/components/basic-dates). On an exported page without JavaScript, a date field is the one of the browser.

The names of months and days come from the browser. Other words, such as "Next month", come from you, through `LocalDateLabels`. The week starts on the day that is usual for the language, unless you pass `firstDay`.
