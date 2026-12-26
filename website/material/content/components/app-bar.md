---
title: App bar
description: The bar at the top of a page, with its name, a button for the menu, and a few actions. It can stay, leave, or rise while people scroll.
components: AppBar, Toolbar
looks: appBar, toolbar
---
An `AppBar` is the colored sheet, and a `Toolbar` in it is one row with everything in the middle of its height. Give the buttons `color: "inherit"`, so they take the color of the text on the bar.

::example app-bar/bar

A [Scaffold](/components/scaffold) puts a bar, a menu, and the content of a page together.

## Where it is

| `position` | What it does |
|---|---|
| `fixed`, the default | Stays while the page scrolls, and takes no room. Begin the page with an empty `Toolbar()`, or the bar hides its first lines |
| `sticky` | Stays too, and keeps its room |
| `static` | Scrolls away with the page |
| `absolute`, `relative` | As in CSS |

With `sticky` there is nothing to remember, so take it when you can.

## While people scroll

::example app-bar/scrolling

- `elevateOnScroll` lets the bar lie flat at the top, and rise as soon as something is below it.
- `hideOnScroll` takes it away while people scroll down, and brings it back while they scroll up. While something in it has the focus, it stays.

Both follow the page, or the box that the bar is in.

## In dark mode

The bar gets gray in dark mode. A large area in a strong color is too bright there. `enableColorOnDark` keeps the color.

## Do and do not

do: Give the name of the page `as: "h1"`, or `as: "span"` when it is the name of the app.
do: Say `elevation: 0` with a `colors.border` for a bar with a line in place of a shadow.
not: Put more than two or three actions into it. The rest belongs into a [menu](/components/menu).
not: Use `position: "fixed"` without a `Toolbar()` below it.

## Colors and parts

These names work in `colors` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
