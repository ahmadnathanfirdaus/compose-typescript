---
title: Page frame
description: The bars, menus, and buttons around the content of a page.
components: Scaffold, TopAppBar, BottomAppBar, NavigationSuiteScaffold, BottomSheetScaffold
---
## Scaffold

A `Scaffold` puts the bars in their places and the content into a `<main>`. The page itself scrolls, and not a box inside it. So the back button returns to the right place, and the address bar of a phone hides as usual.

::example scaffold/frame

It also takes care of details that are easy to forget: links to a heading stop below the top bar, messages appear above the bottom bar, and `skipLinkLabel` adds a link that lets keyboard users jump over the menu.

## One menu for all widths

`NavigationSuiteScaffold` takes one list of pages and shows it as a bar on phones, a rail on tablets, and a drawer on wide screens. All three are in the HTML, and CSS shows one of them. That way the exported page is right before JavaScript runs.

```ts
import { Icon } from "compose-typescript";
import { NavigationSuiteScaffold, Text } from "compose-typescript/ui";

const HOME = "M4 11l8-7 8 7v9H4z";
const LIST = ["M5 6h14", "M5 12h14", "M5 18h14"];

export const AppFrame = (page: () => void) => {
  NavigationSuiteScaffold({
    navigationLabel: "Main menu",
    items: [
      { label: "Home", href: "/", icon: () => Icon(HOME) },
      { label: "Lists", href: "/lists", icon: () => Icon(LIST) },
    ],
    skipLinkLabel: "Skip to content",
  }, page);
};
```

## Bars with actions

`TopAppBar` has four variants. The medium and large ones shrink while the page scrolls. `BottomAppBar` holds actions for the page; for links to other pages use a [NavigationBar](/components/navigation).

::example scaffold/actions

## A sheet that stays

::example scaffold/bottom-sheet

## Options

::components
