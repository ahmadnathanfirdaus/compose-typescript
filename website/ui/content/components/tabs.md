---
title: Tabs
description: Parts of one page next to each other, or pages that belong together.
components: Tabs, NavigationTabs
looks: tabs, navigationTabs
---
`Tabs` switch between parts of one page. The open one is a raised key in a sunken tray.

::example tabs/ferry

When every tab has an address of its own, use `NavigationTabs`: they are links, and they work without JavaScript. For the main pages of an app, use a [navigation bar](/components/navigation-bar).

- `variant: "primary"` gives the open tab the accent.
- `fill: true` shares the whole width.
- When the tabs do not fit, the row scrolls sideways and fades out where there is more.
- For a tab inside a tab, use a [segmented button](/components/segmented-button).

## Keyboard

| Key | What it does |
|---|---|
| Tab | Goes to the open tab, and then into its content |
| Left, right, Home, End | Open another tab |

`NavigationTabs` are links, so Tab goes from one to the next.

## Do and do not

do: Use one or two words for a tab.
not: Use tabs for steps that have to be done in order. That is a [stepper](/components/stepper).
not: Split something that people want to compare into tabs.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-of-component-everywhere).

::looks

## Options

::components
