---
title: Developer panel
description: See which composable drew something, what it remembers, and why it runs, on the page itself.
---
The dev server puts a small handle at the edge of every page. Click it, or press **Alt+Shift+C** (**⌥⇧C** on a Mac), and the panel opens. Nothing of it is in your build.

| Tab | Answers |
|---|---|
| Composables | What is this, where is it in the code, and what does it hold? |
| Runs | What runs again, and why? |
| Log | What did `Log` write, and what failed? |
| Page | Which route is this, with which data, and how does it look for others? |

## What is this?

Press the button with the arrow, then click something on the page. The page does not notice the click. The panel shows

- where the composable is called and where it is written. Click a place to open it in your editor
- the composables around it
- its arguments, by name
- its state: everything it keeps with `remember`, `rememberSaveable`, or a ViewModel, by the name of the variable
- its effects with their keys, and the CompositionLocals at this place

This also works for a dialog that is open. With the keyboard, the arrow keys go to the composables around an element, Enter takes one, and Escape stops.

## Change a state

Texts, numbers, and switches of a state can be changed in the panel, also deep inside: a field of an object in a state, an entry of a state list, or a state in a ViewModel. Press Enter, and the page follows. What is not in a state is only shown, because nothing would run again.

## The tree

It starts with the composables that you wrote. "And what they call" adds `Column`, `Text`, and other components at the places where you use them, "Everything" what is inside of those. The filter looks at names, keys, and the first text among the arguments.

## Why does it run?

While the panel is open, composables that run again get a frame on the page, and the Runs tab counts them. Open one to see the reasons:

- **State total of CartPage changed**, with the line that changed it
- **Argument post changed**
- **Argument options is another object with the same content.** This run was for nothing. Keep the object with `remember()`, or make it outside of the composable
- a static CompositionLocal around it changed, its code changed, or it was asked to

More than ten runs in a second are marked. "ms" is the time a composable took without other composables in it. Safari only measures whole milliseconds, so look at the sum of many runs there.

State that you read inside of `Column(() => { ... })` runs the Column again, and not the composable around it. The list then shows "Column in CartPage".

Press Clear, do one thing on the page, and look at what is in the list.

## Log

The last lines of [`Log`](/docs/logging) and the last errors, also from before the panel was open, with the line they come from. Filter by level, tag, or text.

## Try the page out

The Page tab has switches for light and dark, text at 150% and 200%, right to left, and the density when the page uses Compose UI. Light and dark is the setting of your app, so it stays. The others end when you close the tab of the browser. Text size changes `rem`, but not the widths of [breakpoints](/docs/styling), which follow the setting of the browser.

A page cannot turn on reduced motion for its own styles. Use the settings of your system, or in Chrome the Rendering tab of the developer tools.

A design system of your own can offer choices too:

```ts
if (import.meta.env.DEV) {
  offerThemeChoice(shopTheme, "density", { compact: { space: { s: 4, m: 8 } }, roomy: { space: { s: 12, m: 24 } } });
}
```

## Place and keys

Move the panel to the right, the bottom, or the left with the button at the top, and drag its edge to resize it. On a narrow screen it is always at the bottom. The handle can be dragged along both sides of the window.

Alt+Shift+C opens the panel, leads from the page into it, and closes it from there. Escape closes it as well. The focus then goes back to where it was.

## Tests and turning it off

The page cannot find the panel with its own queries, and neither can Playwright. In a browser that is driven by a test there is no handle either, so nothing is in the way of a click. The keys still work.

```ts vite.config.ts
import composeTs from "compose-typescript/vite";
import { defineConfig } from "vite";

export default defineConfig({ plugins: [composeTs({ devPanel: false })] });
```
