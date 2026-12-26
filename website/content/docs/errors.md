---
title: Errors
description: One broken part does not take the page with it, and the dev server shows what went wrong and where.
---
## When something fails

Without further work, a page that throws is replaced by the error screen of your app (`error` in `createApp`). The layout stays.

To keep a smaller part from taking the page with it, put an `ErrorBoundary` around it:

```ts
ErrorBoundary({
  fallback: (error, retry) => Button({ onClick: retry }, () => Text("Try again")),
}, () => Comments(postId));
```

`retry` composes the content again from scratch: what it remembered is gone. With `resetKeys: [postId]` it is also tried again when the post changes.

| Where it fails | What happens |
|---|---|
| While composing | The fallback is shown |
| In an effect, also after an `await` in `LaunchedEffect` | The fallback is shown |
| In an event handler or `scope.launch()` | It is reported, and the page stays |

The innermost boundary steps in. If its fallback fails too, the next one does.

In exported HTML and on the server, the fallback is part of the page. It gets a neutral error there, because the real one may be private. The browser then tries the content once more.

### Collecting errors

```ts
createApp({ pages, onError: (error, { during }) => Sentry.captureException(error, { tags: { during } }) });
```

`onError` hears about errors while composing, in effects, in event handlers, and in `load()`, in the browser and on the server. They are still written to the console. `ErrorBoundary` has an `onError` of its own for a single part.

## In the dev server

When something fails in the dev server, the page shows what and where:

- the message, and the line in your source with the code around it
- which composables were around it, such as `HomePage > Column > Card`
- for common mistakes, what to do instead

Click the file name to open the line in your editor. Press Escape to close. When you save a repair, the message goes away by itself.
The rest of the page keeps its state. Only after an error in `load()` the page is loaded again.

If an `ErrorBoundary` caught the error, the page still works. Then there is only a small note in the corner that you can open.

Errors in `load()` happen on the server. They show up here with their place too.

The terminal prints the same in short, once per error.

Nothing of this is in your build. To turn it off, also in the terminal for errors in the browser:

```ts vite.config.ts
import composeTs from "compose-typescript/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [composeTs()],
  server: { hmr: { overlay: false } },
});
```

## Hints while you work

The dev server and `vite build` point out mistakes with composables that would otherwise only show when somebody clicks. Each hint names the file, the line, and what to do instead. Hints never stop a build. [ESLint](/docs/eslint) shows the same ones in your editor.

| Hint | What is wrong |
|---|---|
| `composable-in-callback` | `onClick: () => Dialog(...)` builds nothing. Change a state in the handler, and write `if (isOpen.value) Dialog(...)` in the composable. |
| `composable-at-top-level` | `remember()` or a composable runs while the file loads. Move it into a composable. |
| `loop-without-key` | Items of a changing list remember something but have no `key()`. What they remember moves to another item when one is removed. |
| `state-write-while-composing` | `count.value++` in the body of a composable makes it run again without end. Use an event handler or an effect. |
| `lowercase-composable` | `counter()` remembers something, but its name does not say that it is a composable. Call it `Counter`, or `rememberCounter` when it returns a value. |
| `async-composable` | Composing cannot wait. Load data in `load()`, a ViewModel, or `LaunchedEffect`. |

To keep a line as it is, say why:

```ts
// compose-ignore loop-without-key: the list only grows at the end
for (const line of lines.value) Entry(line);
```
