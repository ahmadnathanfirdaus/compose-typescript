# Compose TypeScript

Help for writing interfaces with [compose-typescript](https://ahmadnathanfirdaus.github.io/compose-typescript/), a web framework in the style of Jetpack Compose, and with its design system Compose UI.

![A page in the editor. Composables such as Column, Text, and Button have a color of their own, and a small swatch in front of Colors.primaryText shows its value for light and dark pages.](media/colors-dark.png)

It wakes up when you open a file of a project that uses `compose-typescript`, also in a monorepo. In other projects it does nothing.

## Composables stand out

Composables have another color than plain functions, also when they are called inside of others. It goes by the rule of the compiler: what has the color is a composable, and what does not have it is not.

The color is the one your theme has for components. To choose your own:

```json
"editor.semanticTokenColorCustomizations": { "rules": { "composable": "#3ddc84" } }
```

## Mistakes, while you type

![A menu under LocalRouter.current in an onClick handler offers to read it before, while composing.](media/hints.png)

Some mistakes only show when somebody clicks, such as a composable in an event handler or a list whose items need a `key()`. They are underlined with the same words that the dev server uses. Press `Ctrl+.` (`Cmd+.` on a Mac) to see what can be done about one. Nothing is changed by itself.

## Change the structure

![The menu "Surround With", with Column, Row, Box, Card, AnimatedVisibility, and another composable.](media/surround.png)

Put the cursor on a composable or select several, and press `Ctrl+Shift+R` or open "Compose" in the context menu.

| Command | What it does |
|---|---|
| Surround with... | Puts a `Column`, `Row`, `Box`, `Card`, `AnimatedVisibility`, or any other composable with content around it |
| Remove this one, but keep what is inside | Takes the composable away and moves its content up |
| Extract into a composable... | Moves the selection into a composable of its own, with the values it needs and their types |
| Add a modifier... | Adds `padding`, `background`, and others, whether there is a modifier already or not |

Imports are added where they belong, and the ones nobody needs any more are removed. The rest of the file stays the way you wrote it. When something would not work any more, such as a `const` that is used outside of the selection, the command says so and changes nothing.

There are no keyboard shortcuts from the start. In "Keyboard Shortcuts", look for `composeTypescript`.

## Snippets

Type the first letters at the beginning of a line. The imports come along.

| Type | For |
|---|---|
| `cpage` | A page |
| `cpageload` | A page with `load()` |
| `ccomp` | A component |
| `cslots` | A component with a modifier and slots |
| `cviewmodel` | A ViewModel |
| `crepository` | A repository |
| `ctest` | A test |
| `ctheme` | A theme with `defineTheme()` |

## Colors and documentation

- `Colors.primary` and the colors of your own theme have a swatch: the left half is for light pages, the right half for dark ones. It also works for colors that are made of others.
- Colors that are written out, such as `"#0b6b4a"`, have the color picker of the editor.
- Pointing at a composable tells where it comes from, with a link to its page.

## New projects, and moving from 0.1

Both are in the command palette.

- **compose-typescript: New Project** asks for a folder and a template, and runs `npm create compose-typescript`.
- **compose-typescript: Move from 0.1** runs `npx compose-typescript migrate`. It can also only show what would change.

## Settings

| Setting | |
|---|---|
| `composeTypescript.composableColor.enabled` | The color of composables |
| `composeTypescript.hints.enabled` | Underlined mistakes. Switch it off when the ESLint rules already show them |
| `composeTypescript.colorSwatches.enabled` | Swatches and the color picker |

## Good to know

- It works next to the language service of TypeScript, both the built-in one and TypeScript 7, and does not replace it.
- In the web version of VS Code everything works except for the two commands that need a terminal.
- Cursor and other editors get it from [Open VSX](https://open-vsx.org). They need to be built on VS Code 1.105 or newer.
- The types in "Extract into a composable" come from TypeScript. When one is not certain, it is written as `unknown`, and the command tells you.
- The extension sends nothing anywhere. It has no telemetry and does not use the network. Only the two commands above start `npm` and `npx`, in a terminal that you can see.

Apache-2.0. Something wrong or missing? [Tell us](https://github.com/ahmadnathanfirdaus/compose-typescript/issues).
