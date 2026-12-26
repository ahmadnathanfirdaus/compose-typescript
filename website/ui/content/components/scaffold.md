---
title: Scaffold and bars
description: The frame of a page: the bar at the top, the menu, the content, and the bar at the bottom.
components: Scaffold, TopAppBar, BottomAppBar
looks: scaffold, topAppBar, bottomAppBar
---
A `Scaffold` puts the bars in their places and the content into a `<main>`. The page itself scrolls, and not a box inside it. So the back button returns to the right place, and the address bar of a phone hides as usual.

::example scaffold/frame

It also takes care of details that are easy to forget: links to a heading stop below the top bar, messages appear above the bottom bar, and `skipLinkLabel` adds a link that lets keyboard users jump over the menu.

For one menu that fits all widths, use a [NavigationSuiteScaffold](/components/navigation-bar).

## Bars with actions

`TopAppBar` has four variants: `small`, `centerAligned`, `medium`, and `large`. The last two shrink while the page scrolls. `BottomAppBar` holds actions for the page, within reach of a thumb.

::example scaffold/actions

A bar lies flat with a line, and stands above the page once content passes under it. `colors.border` is the line, and `colors.scrolled` the background of a `TopAppBar` while content is under it.

## Keyboard

| Key | What it does |
|---|---|
| Tab, as the first key on a page | Shows the link that jumps over the menu |

## Do and do not

do: Use one `Scaffold` per page, in the layout of the app.
do: Set `skipLinkLabel` when there is a menu.
not: Put links to other pages into a `BottomAppBar`. That is a [navigation bar](/components/navigation-bar).

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-of-component-everywhere).

::looks

## Options

::components
