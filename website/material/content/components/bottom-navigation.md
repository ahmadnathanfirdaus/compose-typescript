---
title: Bottom navigation
description: Three to five main pages at the bottom of a phone, within reach of a thumb, each with an icon and a word.
components: BottomNavigation, BottomNavigationAction
looks: bottomNavigation, bottomNavigationAction
---
Three to five main pages at the bottom of a phone. With `href` each one is a link, and the one of the address is open by itself.

::example bottom-navigation/pages

Without an `href`, `value` says which one is open, and `onValueChange` which one people want.

## Labels

Only the open one shows its label. Screen readers get all of them. With `showLabels` on the bar everybody sees them, and `showLabel` says it for one action.

## At the bottom of the screen

The bar lies where you write it. As the `bottomBar` of a [Scaffold](/components/scaffold) it stays at the bottom of the screen:

```ts
Scaffold({
  bottomBar: () => BottomNavigation({ contentDescription: "Main pages", showLabels: true }, () => {
    BottomNavigationAction({ label: "Things", icon: () => SvgIcon(TOOLS), href: "/" });
    BottomNavigationAction({ label: "Helpers", icon: () => SvgIcon(PEOPLE), href: "/helpers" });
  }),
}, () => Typography("The page"));
```

It keeps room for the line at the bottom of phones without a button.

## Keyboard

| Key | What it does |
|---|---|
| Tab | Goes from one action to the next |
| Enter | Opens it. Space does the same where there is no `href` |

## Do and do not

do: Use `showLabels` with three or four pages. An icon alone makes people guess.
do: Use a [drawer](/components/drawer) or [tabs](/components/tabs) on wide screens.
not: Put an action such as "Save" into it. It is for places.
not: Give it more than five pages.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
