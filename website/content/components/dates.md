---
title: Date and time pickers
description: Fields to type a date into, calendars to choose one from, and both for times.
components: DatePickerField, TimePickerField, DateTimePickerField, DatePicker, MultipleDatePicker, DateRangePicker, DatePickerDialog, TimePicker
---
These come from `compose-typescript/date`, so an app without dates does not download them. A date is a text such as `"2026-12-26"` and a time is `"19:30"`. The page about [dates and times](/docs/dates) says why.

## Fields

People can type a date in the order of their language, or open a calendar. The field gives `null` until the text is a date that may be chosen.

::example dates/fields

The words come from `LocalDateLabels`. The examples on this page share one file for them, and an app sets them once for every language. When a word is missing, the component says so while you develop.

## Calendars

::example dates/calendars

## From and to

`onValueChange` runs after both clicks. After the first one, `end` is still `null`.

::example dates/range

## Times

::example dates/time

With `dial: true` there is also a clock with a hand to drag. The arrow keys work on it as well.

## Options

::components
