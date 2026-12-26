# Compose Material

`compose-typescript/material`. Names, variants, and default values are like those of Material UI, but the code is Compose: options in one object, content as a function, `Modifier` in place of `sx`. It needs no provider and no font package. We belong neither to MUI nor to Google.

## Not like Material UI

| You may expect | Here |
|---|---|
| `sx`, `style`, `className` | `modifier`, and `colors`, `parts`, `shape`, `textStyle`, `contentPadding` |
| `onChange={(e) => ...}` | `onValueChange: (value) => ...`, `onCheckedChange: (checked) => ...` |
| `disabled` | `enabled: false` |
| `error={true} helperText="..."` | `error: "What is wrong"`, which replaces `helperText` |
| `onClose` of a dialog, menu, or drawer | `onDismissRequest` |
| `aria-label` | `contentDescription`, needed for icons that are buttons |
| `<MenuItem>` inside of a `Select` | `options: [{ value, label }]` |
| `component="h1"` | `as: "h1"` |
| `anchorEl` of a menu | Put the button and its `Menu` into one `Box({ modifier: Modifier.position("relative") }, ...)`. That is the place it opens at |
| `<ThemeProvider theme={createTheme({ palette })}>` | `createApp({ theme: materialTheme({ colors: { primary: "teal" } }) })` |
| `theme.palette.text.secondary`, `theme.spacing(2)` | `Colors.textSecondary`, `spacing(2)` |
| `@mui/icons-material` | `SvgIcon("M4 12h16")`, or `createSvgIcon()`. The path is filled, 24 by 24 |
| `Grid item xs={12} md={6}` | `Grid({ size: { xs: 12, md: 6 } }, content)` inside of `Grid({ container: true, spacing: 2 }, ...)` |
| `<FormControlLabel control={<Checkbox />}>` | `Checkbox({ label: "I agree", ... })` |

`Box`, `Grid`, and `Link` of Material have the same names as those of `compose-typescript`. Import each from one place only.

## A page

```ts src/main.ts
import { createApp } from "compose-typescript";
import { AppBar, Container, CssBaseline, Toolbar, Typography, materialBreakpoints, materialTheme } from "compose-typescript/material";

export default createApp({
  pages: import.meta.glob("./pages/**/*.ts"),
  theme: materialTheme({ colors: { primary: "#00695c" }, components: { button: { variant: "contained", disableElevation: true } } }),
  breakpoints: materialBreakpoints,
  layout: (page) => {
    CssBaseline();
    AppBar({ position: "sticky" }, () => Toolbar(() => Typography("Library", { variant: "h6", as: "p" })));
    Container({ as: "main", maxWidth: "md" }, page);
  },
});
```

A color with one value gets a tone for dark mode by itself, which can look dull: give `{ light: "#00695c", dark: "#4db6ac" }` for the main one. The default `info` and `warning` are too light for small text on white (under 4.5:1); set `infoText` and `warningText` when you write with them.

`components` also sets what an option is where nobody gives it, such as the `variant` above. `density: "compact"` makes everything lower. `Scaffold` holds an `AppBar`, a `Drawer`, and the content together.

```ts src/pages/books.ts
import { Modifier, key, mutableStateOf, remember } from "compose-typescript";
import { Button, Card, CardActions, CardContent, Colors, Dialog, DialogActions, DialogContent, DialogTitle, Grid, Stack, TextField, Typography, spacing } from "compose-typescript/material";

const BOOKS = [{ id: 1, title: "Rain", author: "A. Writer" }, { id: 2, title: "Salt", author: "B. Writer" }];

const BooksPage = () => {
  const query = remember(() => mutableStateOf(""));
  const lent = remember(() => mutableStateOf<string | null>(null));

  Stack({ spacing: 3, modifier: Modifier.padding({ vertical: spacing(4) }) }, () => {
    Typography("Books", { variant: "h4", as: "h1" });
    TextField({ label: "Search", value: query.value, onValueChange: (text) => (query.value = text), fullWidth: true });
    Grid({ container: true, spacing: 2 }, () => {
      for (const book of BOOKS.filter(({ title }) => title.toLowerCase().includes(query.value.toLowerCase()))) key(book.id, () => {
        Grid({ size: { xs: 12, sm: 6 } }, () => Card({ variant: "outlined" }, () => {
          CardContent(() => {
            Typography(book.title, { variant: "h6", as: "h2" });
            Typography(book.author, { variant: "body2", color: "textSecondary" });
          });
          CardActions(() => Button({ onClick: () => (lent.value = book.title) }, () => Typography("Borrow")));
        }));
      });
    });
  });

  Dialog({ open: lent.value !== null, onDismissRequest: () => (lent.value = null) }, () => {
    DialogTitle(`Borrow ${lent.value ?? ""}?`);
    DialogContent(() => Typography("For two weeks.", { modifier: Modifier.color(Colors.textSecondary) }));
    DialogActions(() => Button({ variant: "text", onClick: () => (lent.value = null) }, () => Typography("Close")));
  });
};
export default BooksPage;
```

- Text is `Typography("...", { variant })`, also inside of a `Button`. `variant` chooses the element; `as` corrects it, so a page has one `h1`.
- `spacing` of `Stack` and `Grid` counts steps of 8 px. Sizes in a `Modifier` are px: use `spacing(2)` there.
- Options that take a value per width: `{ xs: 12, md: 6 }`.

## Tables, forms, messages

- `Table({ caption, rows, rowKey, columns: [{ id, header, cell, sortBy }] })` sorts by itself. Put it into `TableContainer({ variant: "outlined", contentDescription: "Orders" }, ...)`, which scrolls sideways on phones, with the keyboard too. The caption is shown below the table; `parts: { caption: visuallyHidden }` hides it. The parts exist too: `TableContainer`, `TableHead`, `TableBody`, `TableRow`, `TableCell("text", { align: "end" })`, `TableSortLabel`, `TablePagination`.
- `DataGrid({ caption, columns, rows, rowKey })` searches, filters, groups, and selects. Its columns are `DataColumn` from `compose-typescript`, with `value` in place of `sortBy`. Keep them in `remember`.
- `DatePicker`, `TimePicker`, `DateRangePicker` are in `compose-typescript/material/date`, and their values are texts such as `"2026-12-26"`. `RichTreeView` shows a tree.
- Fields take `...form.field("email")` of `rememberFormState`: see [framework.md](framework.md#forms).
- One of a few things next to each other: `ToggleButtonGroup({ exclusive: true, required: true, value, onValueChange, contentDescription }, ...)` with `ToggleButton`. It fits for light, dark, and like the device.
- `Snackbar(state)` shows what `state.show("Saved")` says. The state is `new SnackbarHostState()` in `remember`, from `compose-typescript`.
- Something in the look of an alert: `Alert({ severity: "error" }, () => Typography("..."))`.

## Dark mode

Follows the device without code when colors come from `Colors`. `setColorMode("dark")` and `rememberColorMode()` are from `compose-typescript`: see [compose-ui.md](compose-ui.md#dark-mode), which works the same here. `MaterialTheme({ mode: "dark" }, content)` is for a part of a page.
