---
title: Time picker
description: Fields and a clock for a time, and one field for a day together with a time.
components: TimePickerField, TimePicker, DateTimePickerField
looks: timePickerField, timePicker, dateTimePickerField
---
A time is a text such as `"19:30"`. People can type it in many ways: 930, 9.30 pm, 21:30.

::example time-picker/fields

These come from `compose-typescript/ui/date`. For a length such as "90 minutes", use a [number stepper](/components/number-stepper).

- `minuteStep: 5` offers every fifth minute.
- A `DateTimePickerField` with a `timeZone` refuses a time that does not exist there, because the clocks were changed. `showTimeZone` writes the zone below it.

## The clock

`TimePicker` is the part that opens. With `dial: true` it has a clock with a hand to drag.

::example time-picker/dial

## Keyboard

| Key | What it does |
|---|---|
| Alt and down | Opens the clock from the field |
| Up, down | One hour or minute |
| Page Up, Page Down | Three hours, or about ten minutes, on the clock |
| Home, End | The first and the last, on the clock |

## Do and do not

do: Show the time zone when people from elsewhere may read it.
not: Offer only a list of all minutes. Typing "930" is faster.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-of-component-everywhere).

::looks

## Options

::components
