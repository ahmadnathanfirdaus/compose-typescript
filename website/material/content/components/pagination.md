---
title: Pagination
description: The pages of a list as numbers and arrows, and a line below a table that says which rows are shown and how many are on a page.
components: Pagination, PaginationItem, TablePagination
looks: pagination, paginationItem, tablePagination
---
The first page is 1, for both components here.

::example pagination/pages

`siblingCount` says how many numbers there are on both sides of the open one, and `boundaryCount` how many at both ends. Dots stand for the others, and the row always has the same number of places, so nothing jumps. On a phone, `siblingCount: 0` keeps it on one line.

## Pages with an address

With `hrefFor` every number is a link. It works before the script is there and in a new tab, and search engines find all pages:

```ts
const Pages = (page: number) => Pagination({ page, count: 12, hrefFor: (to) => `/things?page=${to}` });
```

Without it, `onPageChange` gets the page that people want. `pageCountOf(items, pageSize)` works out the `count`.

## Below a table

::example pagination/table

`TablePagination` is a cell, for a row in a `TableFooter`. With `as: "div"` it goes below the table. Leave `count` out while nobody knows how many rows there are.

A [DataGrid](/components/data-grid) has all of it built in.

## Places of your own

With content, `Pagination` asks you for every place: a number, "first", "previous", "next", "last", or "gap".

```ts
Pagination({ page: 2, count: 9, hrefFor: (to) => `/things?page=${to}` }, (to) => {
  PaginationItem({ to }, to === "next" ? () => Typography("Next") : undefined);
});
```

`pageLabel` says for screen readers what a number or an arrow does, in the language of your app.

## Keyboard

| Key | What it does |
|---|---|
| Tab | Goes from one place to the next |
| Enter | Opens the page. Space does the same where there is no `hrefFor` |

## Do and do not

do: Use `hrefFor` for pages that people want to find again or send to somebody.
do: Go back to page 1 when the number of rows per page changes.
not: Count from 0. Page 1 is the first one here, also in `TablePagination`.
not: Show it when there is only one page.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
