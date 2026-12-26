---
title: Data table
description: A table that people can sort, search, filter, group, select from, and arrange as they like.
components: DataTable
looks: dataTable
---
It stays a real table for screen readers, also with thousands of rows. For rows that are only read, a [Table](/components/table) is much smaller to download.

::example data-table/plants

- A column can be sorted as soon as it has a `value`.
- When the table gets narrower than `cardsBelow`, 600 px by default, every row becomes a card.
- Shift with a click on a head sorts by several columns. Shift with a checkbox selects a range.
- From 100 rows on, only those near the screen are on the page.
- Groups fade, and the details of a row, the filters, and the bar for selected rows slide. `animationSpec: null` switches all of that off.
- Keep `columns` in `remember`. New objects on every run would make every row run again.

## Rows from a server

With `pagination` for a server, sorting and filtering are its work. `onQueryChange` tells you what is wanted, and the table shows the rows as they come.

## Arrange the columns

`hasColumnMenu` gives every head a menu to move, pin, hide, and group. Heads can be dragged too. It needs a few more words in `labels`, and TypeScript or a clear message says which.

Columns with `groupable: true` can be grouped from their menu, or from the start with `initialGroupBy`. The `footer` of a column is also the sum of each group.

## Saved views

A view is everything that people arranged, as one plain object.

```ts
const Orders = (keep: (view: DataTableView) => void, saved: DataTableView) => {
  const state = rememberDataTableState({ storageKey: "orders" });
  Button({ onClick: () => keep(state.saveView("Late orders")) }, () => Text("Save this view"));
  ToggleButton({ checked: state.isShowing(saved), onCheckedChange: () => state.showView(saved) }, () => Text(saved.name ?? "View"));
};
```

What a view leaves out stays as it is. Give a renamed column `formerIds: ["client"]`, and old views still fit.

## Keyboard

| Key | What it does |
|---|---|
| Tab | Goes through the heads, the checkboxes, and the buttons |
| Enter, Space | Sort by a head |
| Shift and Enter on a head | Sorts by one more column |

With `navigation: "grid"` it works like a spreadsheet: one stop for Tab, arrow keys between cells, and Enter to go into a cell. It is for tables whose cells hold buttons or fields.

## Do and do not

do: Keep the number of columns small, and hide the rest at first with `initiallyHidden`.
do: Give the words once for the whole app with `LocalDataTableLabels`.
not: Load ten thousand rows to show twenty. Let the server do the pages.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-of-component-everywhere).

::looks

## Options

::components
