---
title: Date picker
description: Fields to type a date into, and calendars for one day, several days, or a range.
components: DatePickerField, DatePicker, MultipleDatePicker, DateRangePicker, DatePickerDialog
looks: datePickerField, calendar, datePickerDialog
---
People can type a date in the order of their language, or open a calendar. The field gives `null` until the text is a date that may be chosen.

::example date-picker/fields

These come from `compose-typescript/ui/date`, so an app without dates does not download them. A date is a text such as `"2026-12-26"`. The guide about [dates](framework:/docs/dates) says why.

For a time, use a [time picker](/components/time-picker).

## Calendars

::example date-picker/calendars

- `isSelectable: (date) => dayOfWeek(date) < 6` leaves out days, here the weekend.
- `dayModifier: (date) => ...` marks single days, such as holidays.
- For round days: `parts: { day: Modifier.borderRadius("50%") }`.

## From and to

`onValueChange` runs after both clicks. After the first one, `end` is still `null`.

::example date-picker/range

## Words

The names of months and days come from the browser. Other words come from you, through `LocalDateLabels`. The examples on this page share one file for them, and an app sets them once for every language. When a word is missing, the component says so while you develop.

## Keyboard

| Key | What it does |
|---|---|
| Alt and down | Opens the calendar from the field |
| Arrow keys | One day, or one week up and down |
| Home, End | The start and the end of the week |
| Page Up, Page Down | One month. With Shift one year |
| Enter, Space | Choose the day |

## Do and do not

do: Set `min` and `max`, so nobody books a room for yesterday.
do: Say with `supportingText` which days are possible.
not: Store a day as a JavaScript `Date`. It is another day in another time zone.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-of-component-everywhere).

::looks

## Options

::components
