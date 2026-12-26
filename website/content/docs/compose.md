---
title: Coming from Compose
description: What is the same as in Jetpack Compose, what works differently, and what does not exist here.
---
## The same

- Composables, recomposition, and skipping, including lambdas that keep their identity.
- `mutableStateOf`, `derivedStateOf`, `remember` with keys, `key`, `snapshotFlow`, `produceState`, `movableContentOf`, `retain`.
- `LaunchedEffect`, `DisposableEffect`, `SideEffect`, `rememberCoroutineScope`, `rememberUpdatedState`.
- `CompositionLocal` in both kinds.
- The components of Material by their names, in [Compose UI](ui:/components). [Compose Material](material:/) has the look of Material Design, with the names that it has on the web. Lazy lists with keys and sticky headers, pagers, and `SharedTransitionLayout`.
- The animation functions, and the formulas behind springs and curves, which are translated from AndroidX.

## Different

### State is read with `.value`

Kotlin has `var count by remember { ... }`. TypeScript has no delegates, so it is always `count.value`.

### Arguments come in an object

TypeScript has no named arguments. The options are one object, and the content is the last argument.

```ts
// Kotlin: Column(modifier = Modifier.padding(16.dp)) { Text("Hello") }
Column({ modifier: Modifier.padding(16) }, () => Text("Hello"));
```

### Pixels, not dp

A number is a CSS pixel, which is about one dp. Text sizes can be given in `rem`, so they follow the text size that someone chose in the browser.

### Modifiers have no order

They all land on one HTML element. `padding().background()` equals `background().padding()`. Wrap with a `Box` when you need layers. More on this in [Modifiers](/docs/styling#the-order-does-not-matter).

### The browser does the layout

There is no measure pass for `Row`, `Column`, and `Box`; they are CSS. That makes them right in exported HTML. It also means that you cannot ask for a size while composing, except in `BoxWithConstraints` and `Layout`, which run in the browser.

### Coroutines are promises

A block is an `async` function with an `AbortSignal`. Kotlin stops a cancelled coroutine at the next suspension point. A JavaScript function goes on, so check `signal.aborted` after an `await`, or pass the signal to what you call.

### Composables are found by name

The compiler plugin of Kotlin knows types and annotations. Here the name decides. The [rules and limits](/docs/composables#how-it-finds-composables) are short, and worth reading once.

### Back is the history of the browser

There is no `BackHandler`. Overlays have `closeOnBack`, and `rememberNavigationBlocker()` asks before a page with changes is left. Navigation is a folder of pages with addresses, not a `NavHost`.

### Saved state belongs to a step in the history

`rememberSaveable` survives a reload and the back button. Opening the page again through a link starts clean.

## Names that changed

| Compose | Here |
|---|---|
| `FlowRow` | `Row({ wrap: true })` |
| `AnnotatedString` | `RichText` with several `Text` inside |
| `GridCells.Adaptive(140.dp)` | `Grid({ minColumnWidth: 140 })` |
| `ExposedDropdownMenuBox` | `Autocomplete`, or `SearchableSelect` for a long list |
| `MaterialTheme` | `ComposeUiTheme` |
| `stringResource(R.string.title)` | `stringResource("title")` |
| `painterResource`, `AsyncImage` | `Image({ src })` |
| `Modifier.testTag()` | the same, and it becomes `data-testid` |

## Missing

- `@Preview` and other tools in an editor.
- `LazyHorizontalGrid`, `FlowColumn`, and `ConstraintLayout`.
- `Modifier.layout`, `drawWithContent`, `drawWithCache`, and `Brush`. There is `Canvas`, `drawBehind()`, and CSS.
- `TextFieldState`. Text fields work with a value and `onValueChange`.
- Dynamic color from a wallpaper. A browser does not know it.
- Actions for accessibility services. Browsers have nothing like custom actions, so every action needs a real button.
- `AndroidView`, window insets as an API, and handwriting. They belong to Android. Room for the notch is part of `Scaffold`.

If you miss something that is not on this list, look at the components [of the framework](/components), [of Compose UI](ui:/components), and [of Compose Material](material:/components).
