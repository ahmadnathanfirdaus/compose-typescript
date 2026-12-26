---
title: Context menu
description: A menu for the right mouse button, a long press, and the menu key.
components: ContextMenuArea
---
An area with a menu for the right mouse button, a long press, and the menu key.

> Nobody sees that it is there, and some people cannot open it. Always offer the same actions somewhere visible too, such as a button in the row.

::example context-menu/messages

One area serves a whole list. Mark each row with `contextMenuItem(row)`, and `menu` gets the one that was pressed. Fill it with the items of a [menu](/components/menu).

- `onlyItems` opens the menu only on something that is marked. Without it, `item` can be `undefined`.
- In a table, use `DataTable({ ..., rowModifier: (row) => contextMenuItem(row) })` inside one area.
- Text fields keep the menu of the browser. `allowNative: ["fields", "links", "images"]` keeps it on links and pictures too. Shift with a right click always opens that one.
- Of areas inside each other, the innermost wins. `includeOuter: true` adds the items of the one around it.
- On touch screens, text inside the area cannot be selected.

Its look is that of `dropdownMenu` in a theme.

## Keyboard

| Key | What it does |
|---|---|
| Menu key, Shift+F10 | Open the menu for what has the focus |
| Up, down, Home, End, letters | Move in the menu |
| Escape | Closes it |

Rows need something that can have the focus, such as a button.

## Do and do not

do: Move the focus to the next row after one was deleted, or put the list into `keepFocusInside()`.
not: Put anything there that cannot be found elsewhere.

## Options

::components
