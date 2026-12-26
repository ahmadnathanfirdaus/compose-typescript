---
title: Tabs
description: Several views in one place, with a line below the open one. With panels, as a row that scrolls, or as links to pages.
components: Tabs, Tab, TabContext, TabPanel
looks: tabs, tab, tabPanel
---
`TabContext` ties the tabs to their panels, wherever those are inside of it. Each `TabPanel` has the `value` of its `Tab`.

::example tabs/panels

A panel is only on the page while its tab is open. `keep: "visited"` hides it after that, so what was typed in it stays, and `keep: "always"` makes all of them at the start.

`Tabs` also works without panels, with its own `value` and `onValueChange`.

## Many tabs, and narrow screens

::example tabs/many

- `variant: "scrollable"` is for more tabs than there is room for. Arrows show at an end where there is more, but not on phones. `allowScrollButtonsMobile` shows them there too.
- `variant: "fullWidth"` shares the width among a few tabs.
- `orientation: "vertical"` puts them below each other.

## Links to pages

Where each tab is a page, use `as: "nav"` and give every tab an `href`. They work before any script runs.

::example tabs/links

When addresses only differ after the "?", say with `value` which one is open.

## Keyboard

| Key | What it does |
|---|---|
| Left, right | Go to the tab before or after. For vertical tabs up and down |
| Home, End | Go to the first and the last tab |
| Enter, Space | Open it |
| Tab | Goes on to the panel |

With `selectionFollowsFocus` the arrow keys open a tab at once. Use it when the panels are there without waiting. Tabs that are links are links for the keyboard too: Tab goes from one to the next.

## Do and do not

do: Use one or two words for each tab.
do: Give a tab with only an icon a `contentDescription`.
not: Use tabs for steps that follow each other. That is a [stepper](/components/stepper).
not: Say `centered` for a row that can get wider than the screen.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
