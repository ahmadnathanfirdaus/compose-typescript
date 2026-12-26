---
title: Basic data table
description: A table to search, sort, filter, select from, and arrange, without a look. It handles thousands of rows, and every row can become a card.
components: BasicDataTable
---
`BasicDataTable` is everything that a table for data does, and nothing of how it looks. For the ready one, see [DataTable](ui:/components/data-table) of Compose UI. To only show a few rows, a [BasicTable](/components/basic-overlays) is enough.

::example basic-data-table/orders

It is a real `<table>`, with the roles and names that screen readers need. Rows that are far from the screen are not on the page. When the table gets narrower than `cardsBelow`, every row becomes a card.

## Its state

`rememberDataTableState()` holds what people change: search, filters, order, page, selection, groups, and how the columns are arranged. The search, the filters, and the page come back with the back button. With a `storageKey`, the columns stay as they are on this device.

```ts
class OrdersViewModel extends ViewModel {
  readonly table = new DataTableState({ initialPageSize: 50 });
  readonly showUnpaid = () => this.table.setFilter("status", ["Open"]);
}
```

The class, `DataColumn`, `DataTableQuery`, and `DataTableView` come from `compose-typescript`, so a ViewModel does not need to know a design system.

## Tools around it

`toolbar`, `cardControls`, `selectionBar`, and `pages` are places for what you draw. They get everything they need, and it follows the table:

```ts
const Orders = (orders: { id: number; name: string }[]) => {
  BasicDataTable({
    caption: "Orders", rows: orders, rowKey: (o) => o.id, pagination: {},
    columns: [{ id: "name", header: "Name", value: (o) => o.name }],
    toolbar: ({ state, columnChoices, exportRows }) => {
      BasicTextField({ label: "Search", value: state.search, onValueChange: (text) => state.setSearch(text) });
      for (const { column, isShown, enabled, onShownChange } of columnChoices) {
        key(column.id, () => BasicCheckbox({ contentDescription: column.header, checked: isShown, enabled, onCheckedChange: onShownChange }));
      }
      if (exportRows) BasicButton({ onClick: exportRows }, () => BasicText("Download"));
    },
    pages: ({ paging }) => {
      const { page, pageSize, totalItems, onPageChange } = paging!;
      BasicPagination({ label: "Pages", page, pageCount: pageCountOf(totalItems, pageSize), onPageChange }, () => {
        BasicPage({ to: "previous", label: "Previous page" }, () => BasicText("‹"));
        BasicPage({ to: "next", label: "Next page" }, () => BasicText("›"));
      });
    },
  });
};
```

`cardControls` is only shown while the rows are cards. Those have no heads to press, so put a choice for the order there, from `sortChoices`, and `pageCheckbox`.

## A menu in every head

With `columnMenu`, people can move, pin, hide, and group columns. The table says what is possible for each one. Heads can then be dragged too.

```ts
const Menu = ({ label, actions, buttonModifier }: DataTableColumnMenu<unknown>) => {
  const isOpen = remember(() => mutableStateOf(false));
  const close = () => { isOpen.value = false; };
  BasicButton({
    contentDescription: label, onClick: () => { isOpen.value = true; },
    modifier: buttonModifier.attr("aria-haspopup", "menu"),
  }, () => BasicText("⋮"));
  BasicMenu({ expanded: isOpen.value, onDismissRequest: close, label }, () => {
    for (const { name, label: text, enabled, run } of actions) {
      key(name, () => BasicMenuItem({ enabled, onClick: () => { close(); run(); } }, () => BasicText(text)));
    }
  });
};
```

## Your own look

A design system passes modifiers and draws the small parts:

| For | Option |
|---|---|
| The box that scrolls, the caption, the row of the head, its cells, the button in them | `frameModifier`, `captionModifier`, `headerModifier`, `headerCellModifier`, `sortButtonModifier` |
| Rows, cells, and the distances around what they show | `rowModifier`, `cellModifier`, `contentModifier` |
| Heads of groups, sums, and messages in place of rows | `groupModifier`, `footerModifier`, `noticeModifier` |
| Texts, checkboxes, the button for details | `text`, `checkbox`, `detailsButton` |
| An arrow in the head, the name of a group, an error, a cell that is still loading | `headerContent`, `groupHeader`, `failure`, `placeholder` |

For states, such as a row that is hovered, use `widgetCss` with these attributes. Call it after `BasicDataTable`, so your rules win over those that the table brings.

| Attribute | On |
|---|---|
| `data-k-dt` | The outermost element. Its value is the density, `comfortable` or `compact` |
| `data-k-dt-box` | The box that scrolls |
| `data-k-row`, `data-k-selected`, `data-k-group`, `data-k-details` | Rows |
| `data-k-pin="start"`, `data-k-pin="end"`, `data-k-tool`, `data-k-align` | Cells that stay in view, those with a checkbox or a button, and those at the end |
| `data-k-dt-sort`, `data-k-group-button`, `data-k-resize`, `data-k-column-menu` | The button in a head, that of a group, the handle for the width, and the place of the menu |
| `data-k-moving` | A head that is dragged |

Give the rows a background. Cells that stay in view take it over, and others move below them.

## Options

::components
