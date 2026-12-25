---
title: Navigation and tabs
description: Ways to the main pages of an app, tabs, and sections that fold open.
components: NavigationBar, NavigationBarItem, NavigationRail, NavigationRailItem, NavigationDrawerItem, PermanentNavigationDrawer, DismissibleNavigationDrawer, ModalNavigationDrawer, Tabs, NavigationTabs, Accordion
---
Items with an `href` are links. They mark themselves as current from the address, also on pages below their own: `/friends` stays marked on `/friends/requests`.

## Bar and rail

A `NavigationBar` with three to five pages belongs at the bottom of a phone; there is one in the example of the [Scaffold](/components/scaffold). A `NavigationRail` is for tablets and small windows.

::example navigation/rail

## Drawers

A permanent drawer is always there, a dismissible one makes room by pushing the content, and a modal one lies on top. The menu of this site on phones is a `ModalNavigationDrawer`.

::example navigation/drawers

## Tabs and sections

`Tabs` switch between parts of one page. When every tab has an address of its own, use `NavigationTabs`: they are links, and they work without JavaScript. An `Accordion` is the `<details>` element of the browser.

::example navigation/tabs

## Options

::components
