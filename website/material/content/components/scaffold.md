---
title: Scaffold
description: The frame of a page: an app bar, a menu at the side, the content in its main part, and a bar or a button at the bottom.
components: Scaffold
looks: scaffold
---
Puts the parts of a page into their places. The page itself scrolls and not a box in it, so the back button returns to the right place, and the address bar of a phone hides as usual.

::example scaffold/frame

You can do without it. App bars and drawers are complete by themselves.

## What goes where

| Option | What belongs there |
|---|---|
| `appBar` | An [AppBar](/components/app-bar) with `position: "sticky"` |
| `drawer` | A [Drawer](/components/drawer) of any variant |
| `floatingActionButton` | A `Fab` or a [SpeedDial](/components/speed-dial). It stays above the bar at the bottom |
| `bottomBar` | A [BottomNavigation](/components/bottom-navigation), or an `AppBar` with `position: "static"` |

`drawerPlacement: "fullHeight"` starts the drawer at the top of the screen, and the bar begins next to it.

## Small things it takes care of

- The drawer starts below the bar. For a bar that is not as high as a regular `Toolbar`, say `appBarHeight`.
- Links to a heading stop below the bar, and not under it.
- `skipLinkLabel` adds a link that leads over the menu to the content.

```ts
Scaffold({
  skipLinkLabel: "Skip to content", contentPadding: 24,
  appBar: () => AppBar({ position: "sticky" }, () => Toolbar(() => Typography("Repair day", { variant: "h6", as: "span" }))),
}, () => Typography("Things to repair", { variant: "h4", as: "h1" }));
```

## Keyboard

| Key | What it does |
|---|---|
| Tab, as the first key on a page | Shows the link that leads over the menu, with a `skipLinkLabel` |

## Do and do not

do: Use one per page, in the layout of the app, so it stays while pages change.
do: Set `skipLinkLabel` when there is a menu.
not: Put a second `<main>` into it. The content is in one already, and `contentAs: "div"` changes that where the page has its own.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
