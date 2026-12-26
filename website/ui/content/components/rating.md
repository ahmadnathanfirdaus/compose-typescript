---
title: Rating
description: Stars, to give a rating or to show an average.
components: Rating
looks: rating
---
With `onValueChange` people give a rating. Without it the stars only show one, rounded to halves.

::example rating/food

Write the exact number and how many people it comes from next to an average. The stars alone do not say it.

- `value: 0` means that nobody has said anything yet.
- With a `name`, a form sends the number.
- `max` is the number of stars, and `size` that of one star in px.

## Keyboard

| Key | What it does |
|---|---|
| Arrow keys | One star more or less |
| Tab | Goes to the stars, and then out |

They are radio buttons. Stars that only show something cannot have the focus.

## Do and do not

do: Say what is rated in the `label`: "How was the food?".
not: Show stars before anybody has given one. Write "No ratings yet".

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-of-component-everywhere).

::looks

## Options

::components
