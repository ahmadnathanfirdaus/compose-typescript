---
title: Tree
description: Things inside of things, such as files, chapters, or departments.
components: TreeView
looks: treeView
---
Files and folders, chapters, departments. Rows are quiet, because there are many of them.

::example tree-view/files

For a menu of pages, use a [navigation drawer](/components/navigation-drawer). For two levels that only fold open, use an [accordion](/components/accordion).

A node is `{ id, label, children?, isBranch?, enabled?, data? }`.

- For children that load later, set `isBranch: true` and pass `loadChildren`. After a failure the branch closes, and opening it tries again.
- `selectionMode: "multiple"` takes Ctrl and Shift into account.
- `checked` gives every node a checkbox. `checkedLeaves()` turns that list into the single files.
- `onRename` and `onMove` let people change names and places. Your app changes `nodes` itself in both.
- `rememberTreeState()` is for opening branches from code: `expand(id)`, `expandAll()`, `collapseAll()`, and `reveal(id)`, which opens the way to a node. What is open comes back after a reload.
- Branches slide open, and only the rows on the screen move, so thousands of them take no longer. `animationSpec: null` switches that off.
- `scroll: "self"` makes it a box of its own, which needs a height.

## Keyboard

| Key | What it does |
|---|---|
| Up, down, Page Up, Page Down, Home, End | Move |
| Right | Opens a branch, and then goes into it |
| Left | Closes a branch, or goes to the one around it |
| Letters | Go to a name |
| `*` | Opens everything next to a branch |
| Enter | Opens, or calls `onOpen` |
| Space | Chooses, or turns the checkbox on or off |
| F2 | Changes the name, with `onRename` |
| Ctrl+X, Ctrl+V | Move nodes, with `onMove` |

## Do and do not

do: Open the first level at the start, so people see what is in there.
not: Go deeper than people can remember. Three or four levels are a lot.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-of-component-everywhere).

::looks

## Options

::components
