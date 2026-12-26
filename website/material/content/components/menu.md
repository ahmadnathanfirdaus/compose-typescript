---
title: Menu
description: Things to do or to choose, next to the button that opens them, at the right mouse button, or always there as a list.
components: Menu, MenuItem, MenuCheckboxItem, MenuRadioItem, MenuGroup, SubMenu, MenuList, ContextMenu
looks: menu, menuItem
---
Put a `Menu` into a `Box` together with the button that opens it. Give the button `aria-haspopup="menu"` and `aria-expanded`, so people hear that it opens something.

::example menu/actions

It lies above everything, also above dialogs, and goes to the other side when there is no room. Close it in the `onClick` of its items.

- `hint` only shows the keys. Your app has to listen to them.
- `anchor` takes another element, or a point `{ x, y }` in the window.
- `selected` marks the item that is chosen now. It has the focus when the menu opens.

To choose a value in a form, take a [Select](/components/select).

## Choices and more menus

::example menu/choices

`MenuCheckboxItem` is on or off by itself. Of the `MenuRadioItem` in a `MenuGroup`, one is chosen. Both leave the menu open, so people can change several things. `SubMenu` opens beside its item, and below it on narrow screens.

## With the right mouse button

`ContextMenu` is around an area. It opens with the right mouse button, a long press, and the keyboard. One area serves a whole list: mark the rows with `contextMenuItem(row)`, and `menu` gets the one that was pressed. It closes by itself.

::example menu/context

Nobody sees that there is a menu, so offer the same in another place too. In fields for text, the menu of the browser stays.

## Always there

`MenuList` is a menu that is a part of the page, on paper. It takes the same items, and is one stop for Tab.

::example menu/in-page

## Keyboard

| Key | What it does |
|---|---|
| Up, down, Home, End | Move |
| Letters | Go to the next item that begins with them |
| Right, left | Open and close a submenu |
| Enter, Space | Choose |
| Escape | Closes the menu, and the focus goes back |
| Shift and F10, or the menu key | Opens a `ContextMenu` |

## Do and do not

do: Put what people use most at the top, and "Delete" at the end, below a `Divider()`.
do: Put icons into a `ListItemIcon`, and `inset: true` on the `ListItemText` of those without one.
not: Hide the main action of a page in a menu.
not: Use more than two levels.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
