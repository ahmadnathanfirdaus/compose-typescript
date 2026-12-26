---
title: Data grid
description: A table for data that people sort, search, filter, group, select from, and arrange as they like, also with thousands of rows.
components: DataGrid
looks: dataGrid
---
For data that people work with. It stays a real table for screen readers. For rows that are only read, a [Table](/components/table) is much smaller to download.

::example data-grid/repairs

- A column can be sorted and searched as soon as it has a `value`. `cell` draws it in another way.
- `filter` puts a column into the panel with the filters: "text", "choice", "range", "boolean", or a field of your own.
- `showToolbar` shows the buttons above, but only those that have something to do. `exportFileName` adds the one that downloads a CSV file.
- Below 600 px every row is a card. `cardsBelow` is that width, and `false` never does it.
- A page has 20 rows, unless `rememberDataTableState({ initialPageSize })` says otherwise.
- Keep `columns` in `remember()`. New objects on every run would make every row run again.

Without `pagination` all rows are below each other. From 100 rows on, only those near the screen are on the page.

## The menu of a column

It is for the order, and for pinning, moving, grouping, and hiding the column. The heads can be dragged too. `disableColumnMenu` takes both away.

## Groups and details

::example data-grid/groups

Columns with `groupable: true` can be grouped from their menu, or from the start with `initialGroupBy`. The `footer` of a column is also the sum of each group. `rowDetails` adds a button to each row that opens more about it.

## Rows from a server

With a `pagination` that has `page`, `pageSize`, and `totalItems`, the rows are shown as they come. Sorting, searching, and filtering are the work of the server, and `onQueryChange` says what people want. `hrefFor` makes the pages links.

`loading` shows placeholders, or a bar above rows that are there already. `failed` takes the place of the rows, and `onRetry` adds a button to it.

## Read and keep the state

`rememberDataTableState()` reads and changes all of it from outside. `saveView()` gives you what people arranged as a plain object, and `showView()` brings it back.

`selectionActions` draws buttons for the chosen rows, in a bar that opens with the first one.

Words that you do not give are in English. `labels` changes them for one grid, and `LocalDataTableLabels` for the whole app.

## Keyboard

| Key | What it does |
|---|---|
| Tab | Goes through the heads, their menus, the checkboxes, and the buttons |
| Enter, Space | Sort by a head |
| Shift and Enter on a head | Sorts by one more column |

With `navigation: "grid"` it works like a spreadsheet: one stop for Tab, arrow keys between the cells, and Enter to go into one. It is for cells with buttons or fields.

## Do and do not

do: Keep the number of columns small, and hide the rest at first with `initiallyHidden`.
do: Say `descendingFirst: true` for dates and amounts. People want the newest and the highest first.
not: Load ten thousand rows to show twenty. Let the server make the pages.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
