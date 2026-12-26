---
title: Tables
description: A plain table for a few rows, and one that people can sort, search, and arrange.
components: Table, Pagination, DataTable
---
## Which one?

| You want to | Use |
|---|---|
| Show rows to read, and let people sort them by pressing a head | `Table` |
| Let people search, filter, select rows, or arrange the columns | `DataTable` |
| Show thousands of rows, or turn rows into cards on phones | `DataTable` |
| Save what people arranged as a view, or show rows in groups | `DataTable` |
| Draw the whole table yourself | `BasicTable` |

`DataTable` is much more to download, so begin with `Table`. The names of the options are the same where both have them, but a column of `DataTable` has an `id` and a `value`.

## Table

The `caption` names the table, and the first column becomes the header of each row for screen readers. On narrow screens the table scrolls sideways.

A column with `sortBy` can be sorted. Its head is a button with an arrow, and the table does the rest:

```ts
Table({
  caption: "Orders", rows: orders, rowKey: (order) => order.id, initialSort: { column: "Customer", descending: false },
  columns: [
    { header: "Customer", sortBy: (order) => order.customer, cell: (order) => order.customer },
    { header: "Total", align: "end", descendingFirst: true, sortBy: (order) => order.total, cell: (order) => money(order.total) },
  ],
});
```

- `sort` and `onSortChange` keep the order in your own state.
- When a server sorts the rows, or when `rows` is only one page, use `sortable: true` in place of `sortBy`. `onSortChange` then says what people want. With `pagination: { ...rememberPagination(), ... }` that is connected already.

::example tables/table

In an app, use `rememberPagination()` in place of the `remember` in this example. It keeps the page in the address, so it survives a reload and can be shared.

## DataTable

A column can be sorted as soon as it has a `value`. When the table gets narrower than `cardsBelow`, 600 px by default, every row becomes a card.

::example tables/data-table

- Shift with a click on a header sorts by several columns, and Shift with a checkbox selects a range.
- From 100 rows on, only those near the screen are on the page.
- With `pagination` for a server, sorting and filtering are its work. `onQueryChange` tells you what is wanted.
- `hasColumnMenu` gives every head a menu to move, pin, hide, and group. Heads can be dragged too. It needs a few more labels.
- `state.saveView()` gives everything people arranged as one plain object, and `state.showView(view)` puts it back.
- Keep `columns` in `remember`. New objects on every run would make every row run again.

## Options

::components
