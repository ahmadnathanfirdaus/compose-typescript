---
title: Calendar
description: Calendars that are part of the page, for one day, several days, or a first and a last day.
components: DateCalendar, DateRangeCalendar, StaticDatePicker
looks: dateCalendar
---
A calendar that is always there. For a form, a [date picker](/components/date-picker) needs less room, and people can type.

::example calendar/day

It comes from `compose-typescript/material/date`. A date is a text such as "2026-06-13".

- `min`, `max`, and `isSelectable` say which days can be chosen.
- `dayContent` draws something small below a number. Screen readers skip it, so say the same with `dayDescription`.
- `dayModifier` changes the look of single days, such as holidays.
- The name of the month opens the years, and then the months.
- `firstDay` and `locale` follow the language of the page unless you say something else.

For several days, pass a `selection` from `rememberMultipleDateSelection()`.

## A first and a last day

::example calendar/range

After the first press `end` is null. Two months are next to each other from 768 px on, and `calendars: 1` always shows one. `allowGaps: false` refuses a range that goes over a day which cannot be chosen.

## With the date above it

`StaticDatePicker` has the chosen date in large letters above the days, as in the dialog that a date picker opens on a phone.

::example calendar/static

## Keyboard

| Key | What it does |
|---|---|
| Arrow keys | One day, or one week up and down |
| Home, End | The start and the end of the week |
| Page Up, Page Down | One month. With Shift one year |
| Enter, Space | Choose the day |

## Do and do not

do: Say with `contentDescription` what the date is for.
do: Give a calendar without a value an `initialMonth` where this month makes no sense.
not: Mark a day only with a color. Say in `dayDescription` what is special.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
