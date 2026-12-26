---
title: Clock
description: Clocks that are part of the page: a face with a hand to drag, and lists for the hours and the minutes.
components: TimeClock, MultiSectionDigitalClock, StaticTimePicker
looks: timeClock, multiSectionDigitalClock
---
`TimeClock` has a hand to drag, first for the hours and then for the minutes. `MultiSectionDigitalClock` has a list for each. For a form, a [time picker](/components/time-picker) needs less room, and people can type.

::example clock/both

They come from `compose-typescript/material/date`. A time is a text such as "10:10".

## Which times

`min`, `max`, and `minuteStep` work as in the field, and `timeStep` says how many minutes are between two rows of the list, 5 by default. A time outside of the limits becomes the nearest one.

The arrows above the face go to the hours and the minutes. `hideViewSwitcher` leaves them out.

## With the time above it

`StaticTimePicker` has the time in large letters above the clock, as in the dialog that a time picker opens on a phone. The numbers are fields, so people can type there.

::example clock/static

With `hour12: false` the face has two rings. The inner one is for the hours from 12 on.

## Keyboard

| Key | What it does |
|---|---|
| Arrow keys | One hour or one minute |
| Page Up, Page Down | Three hours, or about ten minutes |
| Home, End | The first and the last |
| Enter | Goes from the hours to the minutes |
| Tab | Goes from one list to the next |

## Do and do not

do: Say with `contentDescription` what the time is for.
not: Use a face alone where people know the exact time. Typing is quicker.
not: Ask for a time over midnight with `min` and `max`. Ask for the date as well.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
