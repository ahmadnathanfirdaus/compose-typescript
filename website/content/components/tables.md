---
title: Tables
description: A plain table for a few rows, and one that people can sort, search, and arrange.
components: Table, Pagination, DataTable
---
## Table

The `caption` names the table, and the first column becomes the header of each row for screen readers. On narrow screens the table scrolls sideways.

::example tables/table

In an app, use `rememberPagination()` in place of the `remember` in this example. It keeps the page in the address, so it survives a reload and can be shared.

## DataTable

A column can be sorted as soon as it has a `value`. When the table gets narrower than `cardsBelow`, 600 px by default, every row becomes a card.

::example tables/data-table

- Shift with a click on a header sorts by several columns, and Shift with a checkbox selects a range.
- From 100 rows on, only those near the screen are on the page.
- With `pagination` for a server, sorting and filtering are its work. `onQueryChange` tells you what is wanted.
- Keep `columns` in `remember`. New objects on every run would make every row run again.

## Options

::components
