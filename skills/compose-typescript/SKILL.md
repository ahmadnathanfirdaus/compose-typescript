---
name: compose-typescript
description: How to write apps with compose-typescript, a TypeScript web framework in the style of Jetpack Compose, with its design systems Compose UI and Compose Material. Use this skill before writing, changing, or fixing any code in a project that has compose-typescript in package.json or imports from it, for pages, forms, tables, charts, dialogs, themes, dark mode, ViewModels, tests, and packages of components, even when the request only says "add a page" or "make a button". The framework looks like React, Kotlin, or Material UI but is none of them, and code from memory does not run.
license: Apache-2.0
metadata:
  version: "0.2.0"
---

# compose-typescript

For version 0.2. Compare with `node_modules/compose-typescript/package.json`. If the first two numbers differ, read `node_modules/compose-typescript/skills/compose-typescript/SKILL.md` instead of this file: the package brings the skill that fits it. If there is none, the project has version 0.1, where every component comes from `compose-typescript`, and this skill does not fit.

Interfaces are plain functions that call each other. There is no JSX, no `return` of elements, no hooks from React, and no CSS files. A Vite plugin does the work of the Compose compiler, and the result is HTML and CSS.

```ts src/pages/guests.ts
import { Alignment, Arrangement, Column, Modifier, Row, key, mutableStateListOf, mutableStateOf, remember } from "compose-typescript";
import { Button, Text, TextField, Typography } from "compose-typescript/ui";

export const meta = { title: "Guests" };

const GuestsPage = () => {
  const name = remember(() => mutableStateOf(""));
  const guests = remember(() => mutableStateListOf<string>());

  Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(16), horizontalAlignment: "stretch" }, () => {
    Text("Guests", { as: "h1", style: Typography.headline });
    Row({ horizontalArrangement: Arrangement.spacedBy(12), verticalAlignment: Alignment.Bottom }, () => {
      TextField({ label: "Name", value: name.value, onValueChange: (text) => (name.value = text), modifier: Modifier.weight(1) });
      Button({ onClick: () => { guests.push(name.value); name.value = ""; } }, () => Text("Add"));
    });
    for (const guest of guests) key(guest, () => Text(guest));
  });
};
export default GuestsPage;
```

## What goes wrong most

1. **Call shape.** Options are one object, content is a function and comes last: `Column({ ... }, () => { ... })`, `Button({ onClick }, () => Text("Save"))`. Text takes the text first: `Text("Hi", { as: "h1" })`. Fields take only options.
2. **Names decide.** A function that shows something starts with a capital letter. One that returns a value from state or effects is called `rememberSomething`. A wrong name breaks state without an error. Call composables by their plain name, not as `Tabs.Item()` or `list[0]()`.
3. **State is `.value`,** for reading and writing, and lives in `remember(() => mutableStateOf(0))`. Pushing into a plain array changes nothing on the page: use `mutableStateListOf()`, or set a new array.
4. **No composables in event handlers, effects, or timers.** `onClick: () => Dialog(...)` shows nothing. Set a state there, and write `if (isOpen.value)` or `open: isOpen.value` while composing. This counts for `stringResource()` and `LocalX.current` too: read them above the handler.
5. **No side effects while composing.** No writing of state, fetching, `window`, `document`, current time, or random numbers in the body. HTML is made on another computer. Use an event handler, `LaunchedEffect(key, async (signal) => ...)`, or `DisposableEffect`.
6. **`key(item.id, () => Row(...))`** around the items of a list that can change.
7. **Composables are never `async`.** Data comes from `load()` of the page (while building or on the server, as plain JSON) or from a ViewModel (in the browser).
8. **Look goes through `Modifier`,** a chain with numbers in px: `Modifier.padding({ horizontal: 16 }).background(Colors.surface)`. Order does not matter, because it is all one element; wrap in a `Box` for layers. For what has no method: `Modifier.css({ "scroll-snap-type": "x" })`. There is no `style`, `className`, or `sx`.
9. **Children of a `Column` are as wide as their content.** `horizontalAlignment: "stretch"` makes them fill it, and the `Column` itself needs `Modifier.fillMaxWidth()`. In a `Row`, `Modifier.weight(1)` takes the free room, and `wrap: true` lets it break on phones.
10. **Colors by name, from the design system.** `Colors.muted` follows the theme and dark mode, `"#666"` does not.

## Where names come from

| Import | What |
|---|---|
| `compose-typescript` | state, layout, `Modifier`, pages, `Link`, `Image`, `Icon`, forms, ViewModel, `Basic...` components without a look |
| `compose-typescript/ui` | Compose UI: `Text`, `Button`, `TextField`, ..., `Colors`, `Typography` |
| `compose-typescript/material` | Compose Material: like Material UI in names and variants |
| `compose-typescript/ui/charts`, `/material/charts`, `/charts` | charts, with the look of one or without |
| `/ui/date`, `/ui/files`, `/ui/video`, `/date`, `/network`, `/testing`, ... | one entry per topic |

Use the design system that the project already imports, and do not mix two. Both have a `Button`, with other options.

## Look a name up before you use it

`references/api/` has every public name with its options, one file per import: `ui-date.md` is `compose-typescript/ui/date`, `framework.md` is `compose-typescript`. The files are long, so search and do not read them. Every line begins with its name. Run this in the folder of this skill:

```bash
grep -rE "^(TextField|Table|Modifier.padding)\b" references/api   # options of names you know
grep -rioE "^[a-z.]*(date|calendar)[a-z]*\(" references/api        # which names there are
```

- The name of the file is the import. No line means that the name does not exist.
- A name with `?` may be left out. `modifier?`, `shape?`, `textStyle?`, `contentPadding?`, and `animationSpec?` stand without their type, because it is always the same: a `Modifier`, a corner in px, a text style, a padding, and `null` to switch the animation off.
- `Content` is `() => void`, a function that calls composables. `Size` is a number of px or a CSS text.
- The options of `X` have the type `XProps`.
- What an option does and its default stand in a comment in `node_modules/compose-typescript/src`: `grep -rn "interface TextFieldProps" node_modules/compose-typescript/src`.

## What to read for what

| Task | File |
|---|---|
| Pages, data, links, layout, widths, forms, languages, errors | [references/framework.md](references/framework.md) |
| Screens with `compose-typescript/ui`: which component, dialogs, messages, tables, theme, dark mode | [references/compose-ui.md](references/compose-ui.md) |
| The same with `compose-typescript/material` | [references/material.md](references/material.md) |
| Any chart | [references/charts.md](references/charts.md) |
| Loading and saving in the browser, a server, layers, tests | [references/architecture.md](references/architecture.md) |
| A component of your own, a theme of your own, a package | [references/own-components.md](references/own-components.md) |

## Check the result

1. `npm run typecheck`. It finds wrong options and wrong imports.
2. `npm run build`. It runs every page once, so it also finds what fails while composing. It prints hints such as `loop-without-key` and `composable-in-callback` with file and line. They are mistakes, although the build goes on.
3. `npm test`, if the project has tests.
4. Open the page with `npm run dev`. The terminal shows errors of the browser too. Look at it narrow and wide, light and dark, and use it with the keyboard.
