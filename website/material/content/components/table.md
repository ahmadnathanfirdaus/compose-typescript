---
title: Table
description: Rows and columns to read and compare, made from a list of columns or from single cells.
components: Table, TableContainer, TableHead, TableBody, TableFooter, TableRow, TableCell, TableSortLabel
looks: table, tableContainer, tableRow, tableCell, tableSortLabel
---
There are two ways to make a table, and both look the same.

| You want to | Way |
|---|---|
| Show one row for each thing, sort them, let people choose one | From its [columns](/components/table#from-its-columns) |
| Cover several columns with one cell, have two rows of heads, or draw rows in a way of your own | From its [parts](/components/table#from-its-parts) |

## From its columns

Say what each column shows, and the table does the rest.

::example table/columns

- `rowKey` tells the rows apart, so each one keeps its state when the order changes.
- A column with `sortBy` has a button as its head. `descendingFirst` begins with the largest, as people expect of amounts and dates.
- The first column names its row for screen readers. `rowHeader` takes another one, by its `id` or `header`.
- `caption` is required. It names the table, and is below it. `parts: { caption: visuallyHidden }` hides it from everybody else.

These options belong to this way:

| Option | What it is for |
|---|---|
| `columns` | One entry for each column, from the start of the line |
| `rows`, `rowKey` | The things, and what tells them apart |
| `initialSort` | The order at first: `{ column: "Thing", descending: false }` |
| `sort`, `onSortChange` | The order in a state of your own |
| `isSelected`, `onRowClick` | Marks rows, and lets people choose one |
| `hover` | A tint on the row below the pointer. On by itself with `onRowClick` |
| `empty` | What shows when there are no rows |
| `moreRows` | Rows of your own after the others |
| `rowHeader` | The column that names the rows. null for none |
| `rowModifier` | A `Modifier` for the rows, or a function that gets the row |

And these to one column:

| Option | What it is for |
|---|---|
| `header` | Its name. `headerContent` shows something else |
| `id` | What `sort` calls it, when that is not the header |
| `cell` | Gets the row, and returns a text or draws something |
| `footer` | A text or content below the rows, such as a sum |
| `sortBy` | Gets the row, and returns what it is sorted by |
| `sortable` | The head can be pressed, and only `onSortChange` runs. For rows that a server sorts |
| `descendingFirst` | The first press sorts from high to low |
| `align`, `padding`, `width` | Where the text is, how much room it has, how wide the column is |
| `headerModifier`, `cellModifier`, `footerModifier` | A `Modifier` for its cells. `cellModifier` can be a function that gets the row |

## Rows to choose

With `onRowClick` people choose a row with a press, or with the arrow keys and Enter. `isSelected` says which rows are marked.

::example table/choose

`stickyHeader` keeps the head in view while a `TableContainer` with a largest height scrolls.

## From its parts

`TableHead`, `TableBody`, and `TableFooter` hold rows, and a `TableRow` holds cells. A cell in the head is a `<th>` by itself.

::example table/parts

- `TableCell(day, { as: "th", scope: "row" })` is the cell that names its row.
- `selected` marks a `TableRow`. To choose a row, people need something to press in it, such as a checkbox.
- To sort, put a `TableSortLabel` into the cell of a head, and give that cell `sortDirection`. You sort the rows yourself:

```ts
TableCell({ sortDirection: "asc" }, () => {
  TableSortLabel({ active: true, direction: "asc", onClick: () => {} }, () => Typography("Day"));
});
```

## On a narrow screen

A `TableContainer` scrolls sideways when the table is wider than the page. With a `contentDescription`, people can reach it with Tab and scroll it with the arrow keys. With `elevation` or `variant` it is also a sheet of paper.

`size: "small"` has lower rows. For low rows everywhere, set the [density](/guide/density).

## Keyboard

| Key | What it does |
|---|---|
| Tab | Goes to the container with a name, and to the heads that sort. Rows to choose are one stop |
| Enter, Space | Sorts by a head, or chooses a row |
| Up, Down | Goes to another row, when rows can be chosen |
| Home, End | Goes to the first or the last of these rows |

## Do and do not

do: Set `align: "end"` for numbers, so people can compare them.
do: Put every table into a `TableContainer`. Without it, a wide one makes the whole page wider.
not: Use a table to arrange a page.
not: Leave out the caption of a table made of parts. It is the name that screen readers say.

## Colors and parts

These names work in `colors` and `parts` of each component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
