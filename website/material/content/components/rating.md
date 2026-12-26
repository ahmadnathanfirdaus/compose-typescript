---
title: Rating
description: Stars, to give a rating or to show one. With halves, words for screen readers, and icons of your own.
components: Rating
looks: rating
---
With `onValueChange` people give a rating. `0` means that nobody has said anything yet.

::example rating/give

`valueText` puts words in place of "4 of 5", and `onHoverChange` tells what a press would choose. The text next to the stars says the same, so screen readers skip it here.

## Showing one

Without `onValueChange` the stars only show a rating. Screen readers read it as one picture: "Average: 4.3 of 5".

::example rating/show

Such a rating is rounded to halves. `precision: 0.1` is more exact.

## Good to know

- Pressing the chosen star again takes the rating back. `clearable: false` and `required` change that.
- `precision: 0.5` lets people give half stars.
- `max` is how many there are, and `icon` with `emptyIcon` draws something else in place of a star.

## Keyboard

| Key | What it does |
|---|---|
| Tab | Goes to the stars, and then out |
| Arrow keys | The next or the previous star |
| Space | Takes the rating back, on the chosen star |

They are radio buttons. Stars that only show something cannot have the focus.

## Do and do not

do: Say what is rated: "How does it work now?".
do: Write the number and how many people it comes from next to an average.
not: Show empty stars where nobody has given a rating. Write "No ratings yet".

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
