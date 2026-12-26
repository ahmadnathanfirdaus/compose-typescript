---
title: Menu
description: Actions and choices next to the button that opens them, with groups and submenus.
components: DropdownMenu, DropdownMenuItem, DropdownMenuCheckboxItem, DropdownMenuRadioItem, DropdownMenuGroup, DropdownSubMenu
looks: dropdownMenu, dropdownMenuItem, dropdownMenuGroup
---
Put the menu into a `Box` together with its button, as in Compose. Give the button `aria-haspopup="menu"` and `aria-expanded`, so people hear that it opens something.

::example menu/view

It lies above everything, also above dialogs, and moves to the other side when there is no room.

- The menu only shows the keys in `shortcut`. Your app has to listen to them.
- A submenu looks like the menu that it belongs to. On narrow screens it opens below its item.
- To choose a value in a form, use a [select](/components/select). For the right mouse button, use a [context menu](/components/context-menu).

## Keyboard

| Key | What it does |
|---|---|
| Up, down, Home, End | Move |
| Letters | Go to the next item that starts with them |
| Right, left | Open and close a submenu |
| Enter, Space | Choose |
| Escape | Closes the menu, and the focus goes back |

## Do and do not

do: Put the action that people use most at the top, and "Delete" at the end.
not: Hide the main action of a page in a menu.
not: Use more than two levels.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-of-component-everywhere).

::looks

## Options

::components
