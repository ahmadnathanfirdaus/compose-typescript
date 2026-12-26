---
title: Navigation bar and rail
description: Three to seven main pages: at the bottom of a phone, at the side of a tablet, or both in one.
components: NavigationBar, NavigationBarItem, NavigationRail, NavigationRailItem, NavigationSuiteScaffold
looks: navigationBar, navigationBarItem, navigationRail, navigationRailItem
---
A `NavigationBar` with three to five pages belongs at the bottom of a phone. The open page is a key that stands out.

::example navigation-bar/bar

A `NavigationRail` with three to seven pages is for tablets and small windows.

::example navigation-bar/rail

Items with an `href` are links. They mark themselves as open from the address, also on pages below their own: `/friends` stays marked on `/friends/requests`.

For parts of one page, use [tabs](/components/tabs). For more than seven pages, use a [navigation drawer](/components/navigation-drawer).

## One menu for all widths

`NavigationSuiteScaffold` takes one list of pages and shows it as a bar on phones, a rail on tablets, and a drawer on wide screens. All three are in the HTML, and CSS shows one of them. So the exported page is right before JavaScript runs.

```ts
import { Icon } from "compose-typescript";
import { NavigationSuiteScaffold } from "compose-typescript/ui";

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

## Keyboard

| Key | What it does |
|---|---|
| Tab | Goes from one page to the next |
| Enter | Opens it |

## Do and do not

do: Put the meaning of a badge into `contentDescription`: "Messages, 3 new".
do: Use one short word for each page.
not: Leave out the words. Few icons are known to everybody.
not: Put an action such as "Write" between the pages. That is a [floating action button](/components/floating-action-button).

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-of-component-everywhere).

::looks

## Options

::components
