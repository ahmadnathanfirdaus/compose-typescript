---
title: Navigation drawer
description: A menu at the side that is always there, makes room, or lies above the page.
components: PermanentNavigationDrawer, DismissibleNavigationDrawer, ModalNavigationDrawer, NavigationDrawerItem
looks: permanentNavigationDrawer, dismissibleNavigationDrawer, modalNavigationDrawer, navigationDrawerItem
---
| Drawer | Where it is |
|---|---|
| `PermanentNavigationDrawer` | Always there, on wide screens |
| `DismissibleNavigationDrawer` | Slides in and makes the content narrower |
| `ModalNavigationDrawer` | Lies above the page, on phones. The menu of this site is one |

::example navigation-drawer/drawers

All of them take `NavigationDrawerItem`, titles, and dividers. Set `aria-expanded` on the button that opens one.

For three to seven pages, a [navigation bar or rail](/components/navigation-bar) takes less room.

## Keyboard

| Key | What it does |
|---|---|
| Tab | Goes through the items. In a modal drawer it stays inside |
| Enter | Opens the page |
| Escape | Closes a modal drawer, and the focus goes back to the button |

## Do and do not

do: Group the items under short titles when there are more than about eight.
not: Hide the main pages behind a menu on a wide screen that has room for them.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-of-component-everywhere).

::looks

## Options

::components
