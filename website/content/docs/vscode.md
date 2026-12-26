---
title: VS Code
description: An extension that gives composables a color of their own, finds mistakes while you type, and changes the structure of a page for you.
---
Search for **Compose TypeScript** in the Extensions view of VS Code or Cursor. If it is not there yet, download `compose-typescript.vsix` from the [newest release](https://github.com/ahmadnathanfirdaus/compose-typescript/releases), and choose "Install from VSIX..." in the menu of the Extensions view. Editors built on VS Code need to be based on version 1.105 or newer.

It wakes up in projects that use `compose-typescript`, also inside a monorepo, and works with the built-in TypeScript as well as with TypeScript 7.

## A color for composables

What has the color is a composable for the compiler, and what does not have it is a plain function. So a wrong name shows at once. The color is the one your theme has for components. To choose another one:

```json
"editor.semanticTokenColorCustomizations": { "rules": { "composable": "#3ddc84" } }
```

## Hints while you type

The hints of the dev server are underlined in the editor, with the same words. `Ctrl+.` shows what can be done, for example wrapping the items of a list in `key()`. If the ESLint rules are on as well, switch one of the two off: `composeTypescript.hints.enabled`.

## Change the structure

Put the cursor on a composable, or select several, and press `Ctrl+Shift+R`.

| Command | What it does |
|---|---|
| Surround with... | Puts a `Column`, `Row`, `Box`, `Card`, `AnimatedVisibility`, or any other composable around it |
| Remove this one, but keep what is inside | The opposite |
| Extract into a composable... | Moves the selection into a composable of its own, with what it needs as arguments |
| Add a modifier... | Adds a method to the `modifier`, and the option itself when it is missing |

Imports come and go with the change. When the result would not work, the command says why and leaves the file alone.

## Snippets

At the beginning of a line: `cpage`, `cpageload`, `ccomp`, `cslots`, `cviewmodel`, `crepository`, `ctest`, `ctheme`.

## Colors and links

`Colors.primary` and the colors of your own theme show their value for light and for dark pages. Colors that are written out have a color picker. Pointing at a composable links to its page in this documentation.

## Projects

The command palette has "compose-typescript: New Project", and "compose-typescript: Move from 0.1", which changes the imports and CSS variables of an older project, or only shows what would change.
