---
title: Lazy lists and pagers
description: Long lists that only keep the rows near the screen on the page, and pages to swipe through.
components: LazyColumn, LazyRow, LazyVerticalGrid, LazyVerticalStaggeredGrid, HorizontalPager, VerticalPager
moved: InfiniteList, PagerIndicator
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

`rememberLazyListState()` and `rememberLazyGridState()` tell which item is first in view, and scroll to one. The position comes back with the back button and after a reload.

## Page by page from a server

A `Pager` loads and remembers. The guide about [lists](/docs/lists#page-by-page) shows one. [InfiniteList](ui:/components/infinite-list) of Compose UI draws it: loading, failed, empty, the items, and the next pages.

## Swiping

::example lists/pager

`rememberPagerState({ pageCount })` holds the open page, and brings it back after a reload. `currentPage` changes halfway through a swipe, and `settledPage` when it has ended. `animateScrollToPage(2)` goes to a page from an event handler.

The dots below it are the [PagerIndicator](ui:/components/carousel) of Compose UI. For your own, read `pager.currentPage`.

## Options

::components

## In Compose UI

These were on this page in version 0.1. They have a look, so they belong to [Compose UI](ui:/) now.

::moved
