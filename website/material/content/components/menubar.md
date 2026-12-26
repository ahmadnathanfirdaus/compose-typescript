---
title: Menubar
description: A bar of menus as in a desktop program, for the actions of a tool such as an editor. One stop for Tab, and arrow keys for the rest.
components: Menubar, MenubarMenu, MenubarItem
looks: menubar, menubarItem
---
A bar of menus for a tool with many actions, such as an editor. `MenubarMenu` opens a menu, and `MenubarItem` does something at once.

::example menubar/document

The items are those of a [Menu](/components/menu). The bar knows which menu is open, so there is no state to keep. Choosing something closes the menu, and a `MenuCheckboxItem` or `MenuRadioItem` leaves it open.

While one menu is open, the mouse only has to pass over the next one.

## Keyboard

| Key | What it does |
|---|---|
| Tab | Goes to the bar, and on to what comes after it |
| Left, right | Go along the bar. From an open menu, to the next one |
| Down, up | Open a menu at its first or its last item |
| Letters | Go to the next name that begins with them |
| Enter, Space | Open a menu, or choose |
| Escape | Closes the menu |

## Do and do not

do: Show the keys for what people do often with `hint`, and listen to them in your app.
do: Use the words of other programs: File, Edit, View.
not: Use it for the pages of a website. Those are links in an [app bar](/components/app-bar) or a [drawer](/components/drawer).
not: Use it on phones. A bar with one [menu](/components/menu) fits better.

## Colors and parts

These names work in `colors` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
