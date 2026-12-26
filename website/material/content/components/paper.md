---
title: Paper
description: A sheet that lies above the page and holds other things, with a shadow or with a line around it.
components: Paper
looks: paper
---
`Paper` is what cards, menus, and dialogs are made of. `elevation` says how far it is above the page.

::example paper/heights

## How high

In light mode a higher sheet has a larger shadow. In dark mode shadows are hard to see, so it also gets lighter.

| `elevation` | What Compose Material uses it for |
|---|---|
| 1 | Something that lies on the page |
| 4 | An app bar |
| 6 | A floating button |
| 8 | A menu |
| 16 | A drawer |
| 24 | A dialog |

`variant: "outlined"` has a line and no shadow. That is quieter when there are many of them.

`Paper` has no room inside. Give it some with `Modifier.padding(16)`.

## A color of your own

With `colors: { container: "gold" }` the text on it becomes dark or light, so it can be read.

## Do and do not

do: Use the same height for things of the same kind.
do: Say what it is with `as: "section"` or `as: "article"`, when it is one.
not: Lay paper on paper on paper. After two sheets nobody sees the difference.

## Colors and parts

These names work in `colors` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
