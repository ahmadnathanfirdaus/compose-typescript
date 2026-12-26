---
title: List
description: Rows below each other with an icon, a second line, or a button, to read or to press.
components: List, ListItem, ListItemButton, ListItemIcon, ListItemAvatar, ListItemText, ListSubheader
looks: list, listItem, listItemButton, listItemIcon, listItemAvatar, listItemText, listSubheader
---
A `List` holds rows, and each row is made of parts: an icon or an avatar, the words, and a button at the end.

::example list/rows

## Rows to read and rows to press

| Row | How |
|---|---|
| Only says something | `ListItem` |
| Can be pressed, or is a link with `href` | `ListItemButton` inside of a `ListItem` with `disablePadding` |
| Has a second button at its end | `secondaryAction` of the `ListItem`. It is next to the row that can be pressed, not inside of it |

A `List` is a `<ul>`, and each `ListItem` an `<li>`. In a `List` with `as: "nav"` or `as: "div"`, a `ListItemButton` can stand by itself.

## Navigation, and a list in a list

`selected` marks the row that is open. `expanded` says whether a row shows more below it, and turns its `expandIcon`. The rows below are in a `Collapse`.

::example list/navigation

## People

With `alignItems: "flex-start"`, the avatar stays at the first line of a longer text. A [Divider](/components/divider) with `variant: "inset"` begins where the words do.

::example list/people

## The name of a list

`subheader` is above the rows and stays at the top while they scroll. `ListSubheader("On the bench", { as: "h2" })` is a heading, which people can jump to with a screen reader. A `ListSubheader` can also stand between two groups of rows.

`contentDescription` names a list without any words above it.

## Keyboard

| Key | What it does |
|---|---|
| Tab | Goes through the rows that can be pressed, and the buttons at their end |
| Enter, Space | Presses the row |
| Enter | Follows a row with `href` |

## Do and do not

do: Begin each row with the word that tells it from the others.
do: Use `dense: true` on the list for many short rows. All rows inside follow.
not: Put a button into a `ListItemButton`. Use `secondaryAction`.
not: Compare numbers in a list. A [Table](/components/table) does that better.

## Colors and parts

These names work in `colors` and `parts` of each component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
