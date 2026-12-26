---
title: Basic menubars, drawers, and pages
description: The menus of a tool, menus at the edge of the screen, and page numbers, all without a look.
components: BasicMenubar, BasicMenubarMenu, BasicMenubarItem, BasicModalNavigationDrawer, BasicDismissibleNavigationDrawer, BasicPagination, BasicPage
---
For the ready ones, see [navigation drawers](ui:/components/navigation-drawer) and the [pagination](ui:/components/data-table) of Compose UI.

## A menubar

::example basic-navigation/menubar

The menus hold the same items as a [BasicMenu](/components/basic-overlays#basicmenu), and the bar keeps track of which one is open. It is one stop for Tab.

- Left and right move along the bar. Down opens a menu at its first item, and up at its last.
- Left and right in a menu go on to the next one. In languages written from right to left it is the other way around.
- Once a menu is open, the mouse only has to pass over the next.
- A choice closes the menu. `BasicMenuCheckboxItem` and `BasicMenuRadioItem` leave it open.

It is for the actions of a tool, such as an editor. The menu of a website is a `<nav>` with links.

## Drawers

`BasicModalNavigationDrawer` lies on top of the page. Escape, a press next to it, and a link inside ask to close it. Its links are in the exported HTML, which those of a [BasicDialog](/components/basic-overlays#basicdialog) are not.

```ts
BasicModalNavigationDrawer({
  open: isOpen.value, onDismissRequest, label: "Main menu", side: "start",
  duration: "200ms", scrim: "rgb(0 0 0 / 0.5)", modifier: Modifier.width(300).background("white"),
}, () => Link({ href: "/" }, () => BasicText("Home")));
```

`BasicDismissibleNavigationDrawer` stands next to the content and makes it narrower. Put both into a `Row`. While it is closed, nobody can reach it with Tab. A drawer that is always there needs no component: a `<nav>` with a label is enough.

The slide is CSS alone. `duration` and `easing` can be values of your theme.

## Pages

::example basic-navigation/pages

`pageSlots(page, pageCount, siblings, boundaries)` says which numbers to show, and `"gap"` where some are left out. There are always as many, so the buttons do not move away under the mouse.

With `hrefFor: (page) => "/list?page=" + page` every number is a link. An arrow with nothing behind it keeps the focus and is marked as disabled.

## Options

::components
