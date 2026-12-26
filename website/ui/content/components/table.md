---
title: Table
description: Rows to read and to sort, and the page numbers below them.
components: Table, Pagination
looks: table, pagination
---
| You want to | Use |
|---|---|
| Show rows to read, and let people sort them by pressing a head | `Table` |
| Let people search, filter, select rows, or arrange the columns | [DataTable](/components/data-table) |
| Show thousands of rows, or turn rows into cards on phones | [DataTable](/components/data-table) |
| Draw the whole table yourself | [BasicTable](framework:/components/basic-overlays) |

`DataTable` is much more to download, so begin with `Table`. The names of the options are the same where both have them, but a column of `DataTable` has an `id` and a `value`.

::example table/orders

The `caption` names the table, and the first column names each row for screen readers. On narrow screens the table scrolls sideways.

In an app, use `rememberPagination()` in place of the `remember` in this example. It keeps the page in the address, so it survives a reload and can be shared.

## Sorting

A column with `sortBy` can be sorted. Its head is a button with an arrow, and the table does the rest:

```ts
const Orders = (orders: Order[]) => {
  Table({
    caption: "Orders", rows: orders, rowKey: (order) => order.id, initialSort: { column: "Customer", descending: false },
    columns: [
      { header: "Customer", sortBy: (order) => order.customer, cell: (order) => order.customer },
      { header: "Total", align: "end", descendingFirst: true, sortBy: (order) => order.total, cell: (order) => money(order.total) },
    ],
  });
};
```

- `sort` and `onSortChange` keep the order in your own state.
- When a server sorts, or when `rows` is only one page, use `sortable: true` in place of `sortBy`. `onSortChange` then says what people want. With `pagination: { ...rememberPagination(), ... }` that is connected already.

## One value that stands out

`rowModifier` and the `cellModifier` of a column get the row: `cellModifier: (order) => (order.isLate ? Modifier.color(Colors.error) : undefined)`. For all rows or cells at once, use `parts`.

## Keyboard

| Key | What it does |
|---|---|
| Tab | Goes to the heads that sort, and to the pages |
| Enter, Space | Sort by a head |
| Arrow keys | Scroll a table that is wider than the page, once it has the focus |

## Do and do not

do: Align numbers at the end, so people can compare them.
do: Use `density: "compact"` around large tables. Rows are then 34 px high.
not: Use a table to arrange a page. That is what `Grid` is for.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-of-component-everywhere).

::looks

## Options

::components
