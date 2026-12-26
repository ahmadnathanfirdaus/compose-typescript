---
title: Date picker
description: Fields for a date or a range, to type the way people write it or to choose from a calendar, which is a dialog on phones.
components: DatePicker, DateRangePicker
looks: datePicker, dateRangePicker, pickersToolbar
---
People type a date the way they write it, or open a calendar with the button. On phones that is a dialog.

::example date-picker/fields

It comes from `compose-typescript/material/date`, so an app without dates does not download it. The value is a text such as "2026-06-06", and null while the field is empty or its text is not a date that can be chosen. [Dates](framework:/docs/dates) says why it is not a JavaScript `Date`.

## What people can type

The order of day and month is that of the language: "6/13/2026" and "13 Jun 2026" both work in English. It is one field for free text, not three small ones, so a date can be pasted.

A year of two digits is never later than `max`. With today as `max`, "95" is 1995.

What is wrong with a text is said below the field once people leave it. `error` is for a message of your own, such as one from a server.

`min`, `max`, and `isSelectable` say which days are possible. `initialView: "years"` begins with the list of years, which is the quickest way to a birthday.

## From and to

`DateRangePicker` has two fields and one calendar with two months. After the first day, `end` is still null. It closes after the last day.

::example date-picker/range

`presets` are buttons above the calendar for ranges that people choose often: `{ label: "This week", rangeOf: (today) => weekAround(today, 1) }`.

## In a form

`name` sends the date as "2026-06-06". Without JavaScript, the field is the date field of the browser. A range has `startName` and `endName`.

## The look

The field takes all that a [text field](/components/text-field) takes: `variant`, `size`, `color`, `fullWidth`. `calendar` says what the [calendar](/components/calendar) looks like, and `toolbar` what is above it on a phone.

## Words

The names of months and days come from the browser. The others are in English until you give them, for the whole app with `LocalDateLabels`, or for one field with `labels`.

## Keyboard

| Key | What it does |
|---|---|
| Alt and down | Opens the calendar from the field |
| Arrow keys | One day, or one week up and down |
| Home, End | The start and the end of the week |
| Page Up, Page Down | One month. With Shift one year |
| Enter, Space | Choose the day |
| Escape | Closes it |

## Do and do not

do: Set `min` and `max`, so nobody books a day that is over.
do: Say in `helperText` which days are possible.
not: Ask for a birthday in a calendar that opens at this month. Use `initialView: "years"`.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
