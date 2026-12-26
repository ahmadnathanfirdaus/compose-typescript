---
title: Time picker
description: Fields for a time, or for a date with a time, to type or to choose from lists, and from a clock on phones.
components: TimePicker, DateTimePicker
looks: timePicker, dateTimePicker
---
People type a time the way they write it, "14:30", "14.30", or "2:30 pm", or choose it from lists next to the field. On phones a clock opens in a dialog.

::example time-picker/fields

Both come from `compose-typescript/material/date`. A time is a text such as "14:30", and a date with a time "2026-06-06T14:30". The value is null while the field is empty or its text cannot be used.

## Which times

- `min` and `max` are the first and the last one. The span cannot go over midnight.
- `minuteStep: 15` only allows every quarter of an hour.
- `hour12` says how it is written: true for "2:30 PM", false for "14:30". Otherwise the language decides.

## A date with a time

`DateTimePicker` is one field for both. It opens a calendar with the lists for the time next to it, and on phones a dialog that asks for the date first.

The value is what a clock on the wall shows. To make a moment of it, which is the same everywhere, use `toInstant()` with a time zone. [Dates](framework:/docs/dates) explains it.

## Take it back

In the popup, what people choose is in the field at once, and "Cancel" brings back what was there. On a phone nothing changes until "OK".

The words of these buttons are in English until you give others, with `LocalDateLabels` for the whole app or `labels` for one field. `digitalClock`, `clock`, and `toolbar` say what the [lists and the clock](/components/clock) look like.

## Keyboard

| Key | What it does |
|---|---|
| Alt and down | Opens the lists from the field |
| Tab | Goes from the hours to the minutes, AM or PM, and the buttons |
| Up, down, Home, End | Go through a list |
| Enter, Space | Choose |
| Escape | Closes it |

## Do and do not

do: Set `minuteStep` to the steps that make sense. Nobody books a room at 14:37.
do: Say in `helperText` which times are possible.
not: Use it for how long something takes. That is a [number field](/components/number-field) with "minutes".

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
