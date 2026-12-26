---
title: Accordion
description: Sections that fold open, for questions and for details that few people need.
components: Accordion
looks: accordion
---
A title that folds open what is below it. It is the `<details>` element of the browser, so it works before any script runs, and searching on the page finds what is inside.

::example accordion/questions

Put accordions into a `BasicAccordion` when one should close the others. It comes from `compose-typescript`, and adds the arrow keys. With the same `group` they close each other without it.

It slides open with the `medium` speed of the [theme](/guide/changing). `animationSpec: null` switches that off for one accordion.

For things inside of things, use a [tree](/components/tree-view).

## Keyboard

| Key | What it does |
|---|---|
| Enter, Space | Open or close |
| Up, down, Home, End | Go to another title, inside a `BasicAccordion` |

## Do and do not

do: Write titles that say what is inside. "More" does not.
not: Fold away what most people need. Every click loses some of them.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-of-component-everywhere).

::looks

## Options

::components
