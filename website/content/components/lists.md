---
title: Lazy lists and pagers
description: Long lists that only keep the rows near the screen on the page, and pages to swipe through.
components: LazyColumn, LazyRow, LazyVerticalGrid, LazyVerticalStaggeredGrid, InfiniteList, HorizontalPager, VerticalPager, PagerIndicator
---
The guide about [lists and tables](/docs/lists) helps to choose between these.

## Ten thousand rows

Rows can have any height. By default a lazy list scrolls with the page; `scroll: "self"` makes it a box of its own, which needs a height.

::example lists/lazy-column

- Give every item a `key`. State and focus then stay with the item when the list changes.
- `rememberSaveable` keeps its value while a row is away. `remember` starts over.
- The search of the browser only finds rows that are on the page. `keepAllItems` changes that, for lists of up to about a thousand items.

## Rows and grids

::example lists/grids

## Page by page from a server

A `Pager` loads, and an `InfiniteList` shows: loading, failed, empty, the items, and the next pages. It loads the next page while scrolling, and there is always a button that does the same. Here only the button does it, so the rest of this page stays reachable.

::example lists/infinite

## Swiping

::example lists/pager

## Options

::components
