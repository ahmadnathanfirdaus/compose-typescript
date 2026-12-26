# Compose UI

`compose-typescript/ui`. It needs no provider and no CSS import. Numbers mean px.

## Which component

| For | Take |
|---|---|
| Text | `Text("...", { as: "h1", style: Typography.headline })`. Styles: `displaySmall`, `headline`, `headlineSmall`, `title`, `titleSmall`, `body`, `bodySmall`, `label` |
| Main, second, and quiet actions | `Button({ variant: "filled" })`, `"tonal"` or `"outlined"`, `"text"` |
| Only an icon | `IconButton({ contentDescription: "Delete", onClick }, () => Icon(PATH))`, with `Icon` from the framework, which takes the `d` of an SVG path |
| A link that looks like a button | `LinkButton({ href }, content)` |
| A box | `Card({ variant: "outlined" }, content)`; for everything else `Surface` |
| One line of text, several, a password | `TextField`, `TextArea`, `SecureTextField` |
| One of a few | `Select`, `RadioGroup`, `SingleChoiceSegmentedButtonRow` with `SegmentedButton` |
| One or several of many | `SearchableSelect`, `MultiSelect`, `Autocomplete` |
| Yes or no | `Checkbox`, `Switch`, with `label` |
| Rows of data | `Table`; with search, filters, and selection `DataTable` |
| A question | `AlertDialog`; other content `Dialog`, `ModalBottomSheet` |
| A short message | `SnackbarHost` |
| Loading, failed, empty | `UiStateContent`, `EmptyState`, `Skeleton` |
| How far something is | `LinearProgressIndicator`, `CircularProgressIndicator`, with `label` and `progress` from 0 to 1. They move smoothly by themselves. For a text in the ring, put both into a `Box({ contentAlignment: Alignment.Center }, ...)` |
| A few pages next to each other | `NavigationTabs`; views on one page `Tabs` |
| The frame of an app | `Scaffold` with `TopAppBar`; with a menu for all widths `NavigationSuiteScaffold` |
| Dates | `DatePickerField` from `compose-typescript/ui/date`. Values are texts: `"2026-12-26"` |

There is no icon set. Use the path of an SVG: `Icon("M5 12h14", { size: 20 })`.

## Dialogs and messages

They are composed all the time, and a state opens them.

```ts
import { SnackbarHostState, mutableStateOf, remember } from "compose-typescript";
import { AlertDialog, Button, SnackbarHost, Text } from "compose-typescript/ui";

export const DeleteButton = ({ name, onDelete }: { name: string; onDelete: () => void }) => {
  const isAsking = remember(() => mutableStateOf(false));
  const messages = remember(() => new SnackbarHostState());
  Button({ variant: "outlined", onClick: () => (isAsking.value = true) }, () => Text("Delete"));
  AlertDialog({
    open: isAsking.value, title: `Delete ${name}?`, confirmLabel: "Delete", dismissLabel: "Keep", destructive: true,
    onConfirm: () => { isAsking.value = false; onDelete(); messages.show(`${name} was deleted.`); },
    onDismissRequest: () => (isAsking.value = false),
  });
  SnackbarHost(messages);
};
```

## Tables

`sortBy` makes a column sortable, and the table does the rest. `cell` gives a text, or calls composables.

```ts
import { remember } from "compose-typescript";
import { Table, Text, type TableColumn } from "compose-typescript/ui";

interface Order { id: number; customer: string; total: number }

export const Orders = (orders: Order[]) => {
  const columns = remember((): TableColumn<Order>[] => [
    { id: "customer", header: "Customer", sortBy: (o) => o.customer, cell: (o) => Text(o.customer, { fontWeight: 600 }) },
    { id: "total", header: "Total", align: "end", descendingFirst: true, sortBy: (o) => o.total, cell: (o) => o.total.toLocaleString("en") },
  ]);
  Table({ caption: "Orders", rows: orders, rowKey: (o) => o.id, columns, initialSort: { column: "total", descending: true }, empty: "No orders yet." });
};
```

- `initialSort.column` is the `id` of a column.
- On phones the table scrolls sideways by itself, in a region that the keyboard reaches. `cellModifier: Modifier.css({ "white-space": "nowrap" })` keeps words whole. `DataTable` turns every row into a card there.
- Write days with `formatDate(row.date, "en")` from `compose-typescript/date`, and sort by the plain `"2026-06-01"`.

Always pass the language to `toLocaleString()` and `Intl`, or the exported HTML and the browser differ. `DataTable` has other columns (`value` in place of `sortBy`) and asks for its words in `labels`.

## Theme

```ts src/main.ts
import { createApp } from "compose-typescript";
import { Colors, Shapes, composeUiTheme } from "compose-typescript/ui";

export default createApp({
  pages: import.meta.glob("./pages/**/*.ts"),
  theme: composeUiTheme({
    colors: { primary: { light: "#0f6b5c", dark: "#5fd0bb" }, background: { light: "#f6f4ef", dark: "#141311" } },
    corners: { medium: 8 },
    density: "compact",
    components: { button: { shape: Shapes.full }, textField: { colors: { label: Colors.muted } } },
  }),
});
```

- One `primary` is enough; the text on it and its other tones follow. Read `src/theme.ts` or `src/main.ts` first, because the project may have this already.
- Names to use in a `Modifier`: `Colors` (`background`, `surface`, `surfaceContainer`, `onSurface`, `muted`, `outline`, `primary`, `onPrimary`, `primaryText`, `error`, `success`, ...), `Spacing`, `Shapes`, `Elevation`, `Sizes`. `primaryText` is the accent as a text, `muted` a quiet text.
- `ComposeUiTheme({ mode: "dark", colors: { ... } }, content)` changes a part of a page.
- One component: `shape`, `textStyle`, `contentPadding`, `colors: { container, content }`, `parts: { label: Modifier... }`, and `modifier` for its outermost element. Which `colors` and `parts` there are stands in `references/api/ui.md`.
- Beyond that, build your own: see [own-components.md](own-components.md).

## Dark mode

It follows the device without any code, as long as colors come from `Colors`. A switch:

```ts
import { rememberColorMode, setColorMode } from "compose-typescript";
import { Select } from "compose-typescript/ui";

const MODES = [{ value: "system", label: "Like the device" }, { value: "light", label: "Light" }, { value: "dark", label: "Dark" }] as const;

export const ModeSelect = () => {
  Select({ label: "Appearance", options: MODES, value: rememberColorMode(), onValueChange: (mode) => setColorMode(mode as "system" | "light" | "dark") });
};
```

In a bar at the top add `hideLabel: true`, which keeps the label for screen readers. The choice is kept, and in the build it is there before the first paint. A switch with two states has to know what `"system"` is: `rememberMediaQuery("(prefers-color-scheme: dark)")`.

## Words

Components bring few words, because nobody knows the language of the app. `UiStateContent` and `InfiniteList` need `labels`, or once around the layout: `LocalLoadingLabels.provides({ loading, failed, retry })`. `DataTable` has `LocalDataTableLabels` from `compose-typescript`, date pickers `LocalDateLabels` from `compose-typescript/date`. The dev server says what is missing.
