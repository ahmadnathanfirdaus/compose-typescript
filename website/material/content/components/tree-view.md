---
title: Tree view
description: Things inside of things, such as files, chapters, or departments, with checkboxes, names to change, and items to move.
components: RichTreeView
looks: richTreeView
---
Files and folders, chapters, departments. A tree is made from data: every node has an `id`, a `label`, and `children` if there is something in it.

::example tree-view/manual

Only the rows near the screen are on the page, so thousands of them are fine. For two levels that only fold open, take an [accordion](/components/accordion).

- `selected` has the ids that are chosen. `selectionMode: "multiple"` takes Shift, Ctrl, and Command into account.
- For children that come later, set `isBranch: true` and pass `loadChildren`. After a failure the branch closes, and opening it tries again.
- `itemIcon` and `itemAction` draw something before the name and at the end of a row.
- `rememberTreeState()` opens branches from code: `expand(id)`, `expandAll()`, and `reveal(id)`, which opens the way to a node.

## Checkboxes

With `checked` every item has a checkbox. A branch in that list stands for all that is in it, so the list stays short. `checkedLeaves()` makes the single items out of it.

::example tree-view/checks

## Change names and places

With `onRename`, F2 puts a field in the place of the name. With `onMove`, people drag items into other branches, or use Ctrl+X and Ctrl+V. Your app changes `nodes` itself in both. `canMove` says where something may land.

## Keyboard

| Key | What it does |
|---|---|
| Up, down, Page Up, Page Down, Home, End | Move |
| Right | Opens a branch, and then goes into it |
| Left | Closes a branch, or goes to the one around it |
| Letters | Go to a name |
| `*` | Opens everything next to a branch |
| Enter | Opens or chooses, and calls `onOpen` |
| Space | Chooses, or turns the checkbox on or off |
| F2 | Changes the name, with `onRename` |
| Ctrl+X, Ctrl+V | Move items, with `onMove` |

## Do and do not

do: Open the first level at the start, so people see what is in there.
not: Go deeper than people can remember. Three or four levels are a lot.
not: Use it for the pages of a site. That is a [drawer](/components/drawer) with a list.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
