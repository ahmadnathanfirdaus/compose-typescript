---
title: Infinite list
description: A list that loads its next page while people scroll, with everything around it.
components: InfiniteList
looks: infiniteList
---
A `Pager` loads, and an `InfiniteList` shows: loading, failed, empty, the items, and the next pages.

::example infinite-list/messages

It loads the next page while scrolling, and there is always a button that does the same. In this example only the button does it, so the rest of this page stays reachable. That is `autoLoad: false`.

The guide about [lists](framework:/docs/lists#page-by-page) shows a `Pager` in a ViewModel.

- `loading` is shown in place of the first page. Skeletons in the shape of an item fit best.
- `columns` or `minColumnWidth` make a grid.
- Only items near the screen are on the page. `lazy: false` keeps all of them.

## Keyboard

| Key | What it does |
|---|---|
| Tab | Goes through what is in the items, and to the button for more |

## Do and do not

do: Say at the end that it is the end.
not: Use it for results that people compare or come back to. [Pages](/components/table) have an address each.
not: Put something important below it, unless `autoLoad` is `false`.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-of-component-everywhere).

::looks

## Options

::components
