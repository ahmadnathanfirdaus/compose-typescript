---
title: List
description: Lists with dots or numbers, and rows with an icon, a second line, and something at the end.
components: BulletList, NumberedList, ListItem
looks: list, listItem
---
The same `ListItem` is a simple item or a whole row. As soon as it gets a slot such as `leading` or `supporting`, or something to do on a click, it becomes a row of at least 48 px.

::example list/rows

- `marker: "none"` takes the dots away.
- A row with `onClick` is a button, and one with `href` a link. `selected` marks the one that is open.
- For values to compare, use a [table](/components/table). For thousands of rows, use a [LazyColumn](framework:/components/lists).

## Keyboard

| Key | What it does |
|---|---|
| Tab | Goes from one row to the next, when rows can be pressed |
| Enter, Space | Press the row |

## Do and do not

do: Put the most important word first. People read the start of each row.
not: Put a button into a row that can be pressed as a whole. Nobody knows which of the two reacts.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-of-component-everywhere).

::looks

## Options

::components
