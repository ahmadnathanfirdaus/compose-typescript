---
title: Basic overlays and tables
description: Dialogs, popups, menus, tooltips, comboboxes, and tables without a look.
components: BasicDialog, BasicPopup, BasicMenu, BasicMenuItem, BasicMenuCheckboxItem, BasicMenuRadioItem, BasicMenuGroup, BasicSubMenu, BasicMenuList, BasicTooltip, BasicCombobox, BasicContextMenu, BasicSpeedDial, BasicSpeedDialAction, BasicSnackbarHost, BasicTable
---
These components bring the keyboard, the focus, and what screen readers need. They have no colors, borders, or spacing.

## BasicDialog
`modifier` is for the `<dialog>`, which fills the screen. The box you see is `panelModifier`, and the area behind it `scrimModifier`.
`contentAlignment` puts the panel in the middle or at an edge. For another place on wide screens, use `panelModifier: Modifier.md((m) => m.align(Alignment.Center))`.

- `enter`, `exit`, `scrimEnter`, `scrimExit`: the content stays until it has left. Without them nothing moves.
- `closeOnBack`: the back button of a phone closes it.
- `dismissible: false`: nothing closes it, for example while something is being saved.
- `modal: false`: the page stays usable. Escape closes it from inside. A press outside closes it only with `dismissOnClickOutside: true`.

### A sheet to drag
```ts
const sheet = rememberDraggableSheet({ open: isOpen.value, onDismissRequest });
BasicDialog({
  open: isOpen.value, onDismissRequest, label: "Comments", contentAlignment: Alignment.BottomCenter, onShown: sheet.onShown,
  panelModifier: Modifier.fillMaxWidth().css({ display: "flex", "flex-direction": "column", "max-height": "90%" }).background("white").then(sheet.panel),
  enter: slideInVertically((h) => h), exit: slideOutVertically((h) => h),
}, () => {
  Element("button", { modifier: sheet.handle, attrs: { "aria-label": "Resize" }, on: { click: sheet.toggle } });
  Element("div", { modifier: sheet.content }, () => Comments(postId));
});
```
For another edge, pass `state: remember(() => new SheetState({ edge: "left" }))`.

## BasicPopup
It belongs to the element around it, to `anchor: ref`, or to a point `anchor: { x, y }`. It changes sides when there is no room, stays on the screen, and follows while scrolling. `focus: "none"` is for popups that only inform.

## BasicMenu

::example basic-overlays/menu
Give the button `aria-haspopup="menu"`. Arrow keys, Home, End, and first letters move through the items. The right arrow opens a `BasicSubMenu` and the left arrow closes it; in languages written from right to left it is the other way around. Items get their state: `BasicMenuCheckboxItem({ checked, onCheckedChange }, ({ isChecked }) => ...)`.

## BasicMenuList
A menu that is a part of the page and always there: `BasicMenuList({ label: "Edit" }, () => BasicMenuItem({ onClick: copy }, () => BasicText("Copy")))`. It takes the same items as `BasicMenu` and has the same keys. It is one stop for Tab: the item that had the focus last, or else the chosen or the first one.

## BasicContextMenu
A menu for the right mouse button, a long press, and the menu key. One area serves a whole list: mark the rows with `contextMenuItem(row)`, and `menu` gets the one that was pressed. Nobody sees that it is there, so offer the same actions in another place too.

## BasicSpeedDial

::example basic-overlays/speed-dial
The mouse, a press, Enter, and the arrow key that points to the actions open it. After a press it stays until something is chosen, or until a press outside or Escape. `direction` is `"up"`, `"down"`, `"start"`, or `"end"`.

The actions are on the page all the time, invisible while it is closed. So they can move with a CSS transition. Give `listModifier` one for `visibility` too, and they stay until it is over.

## BasicSnackbarHost
Messages at the bottom of the screen. Keep a `SnackbarHostState` in a ViewModel, call `show()`, and put the host into the layout once:

```ts
const snackbar = remember(() => new SnackbarHostState());
BasicSnackbarHost(snackbar, { modifier: Modifier.css({ bottom: "16px" }) }, (message, { act, dismiss }) => {
  Row({ modifier: Modifier.background("#222").color("white").padding(12).css({ "pointer-events": "auto" }) }, () => {
    BasicText(message.text);
    if (message.action) BasicButton({ onClick: act }, () => BasicText(message.action!.label));
    if (message.dismissLabel) BasicButton({ onClick: dismiss }, () => BasicText(message.dismissLabel!));
  });
});
```
It announces the message, also while a dialog is open, waits while somebody is reading or using it, and gives the focus back. The layer lets presses through to the page, so what you draw needs `pointer-events: auto`. The [snackbar](ui:/components/snackbar) of Compose UI takes the same state.

## BasicTooltip
`BasicTooltip({ text: "Saves a copy", modifier: look }, () => Button(...))`. `tooltip` draws the inside. With buttons inside, give it a `label`.

## BasicCombobox
`value` is the text in the field, and `onSelect` gets the option, so two options can have the same text. The second argument draws an option and gets `{ isActive, isSelected, isEnabled, query }`.

- `accepts`: `"any"` takes every text, `"listed"` goes back to the last choice (or to `chosenText`), `"select"` cannot be typed in.
- `multiple`: the list stays open.
- `decorationBox`: draws around the text, as in BasicTextField. `listBox` draws around the options, and `optionGroup` adds headings.
- From a server: `rememberSuggestions()` together with `filter: "none"`.

## BasicTable

::example basic-overlays/table
```ts
BasicTable({
  caption: "People", rows: people, rowKey: (p) => p.id, stickyHeader: true, sort: sort.value, onSortChange: (next) => (sort.value = next),
  headerModifier: Modifier.background("#eee"), cellModifier: Modifier.padding(8),
  columns: [{ header: "Name", width: 150, sortable: true, cell: (p) => p.name }, { header: "Age", cell: (p) => p.age, footer: average }],
});
```
With `sortBy: (person) => person.name` a column is sorted by the table itself. With `sortable: true` it only shows the order and asks for another one, for rows that you or a server sort.
`isSelected` marks a row. With `onRowClick` people choose rows by click, or with the arrow keys and Enter, and the table becomes a grid for screen readers.
A sticky header needs a background. On narrow screens, put the table into a box with `horizontalScroll()`. The header then sticks to that box.

## Options

::components
