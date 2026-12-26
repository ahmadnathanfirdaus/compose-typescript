---
title: ESLint
description: The hints of the dev server about mistakes with composables, as rules for your editor and for continuous integration.
---
The dev server and `vite build` show these [hints](/docs/errors#hints-while-you-work) without any setup. The rules are for people who want them in the editor, or want a check to fail because of them. They come with the framework: `compose-typescript/eslint`.

## With ESLint

ESLint 9 or 10 reads TypeScript with typescript-eslint, which does not work with TypeScript 7 yet. New projects have TypeScript 7, so they need TypeScript 6 next to it, under the names that Microsoft suggests:

```json package.json
{
  "devDependencies": {
    "@typescript/native": "npm:typescript@^7.1.2",
    "eslint": "^10.15.0",
    "typescript": "npm:@typescript/typescript6@^6.0.2",
    "typescript-eslint": "^8.77.0"
  }
}
```

`tsc` is still TypeScript 7. A project with TypeScript 6 or older only needs `npm install --save-dev eslint typescript-eslint`.

```js eslint.config.js
import compose from "compose-typescript/eslint";
import { defineConfig } from "eslint/config";
import tseslint from "typescript-eslint";

export default defineConfig(tseslint.configs.base, compose.configs.recommended);
```

`recommended` turns all rules on, as errors, for `.ts` and `.tsx`. To change one: `{ rules: { "compose-typescript/loop-without-key": "warn" } }`.

## With oxlint

[oxlint](https://oxc.rs/docs/guide/usage/linter) runs the same rules and needs no TypeScript package. Its support for plugins in JavaScript is still called alpha.

```json .oxlintrc.json
{
  "jsPlugins": ["compose-typescript/eslint"],
  "rules": {
    "compose-typescript/composable-in-callback": "error",
    "compose-typescript/composable-at-top-level": "error",
    "compose-typescript/loop-without-key": "error",
    "compose-typescript/state-write-while-composing": "error",
    "compose-typescript/lowercase-composable": "error",
    "compose-typescript/async-composable": "error"
  }
}
```

Biome cannot run plugins for ESLint.

## Rules

### composable-in-callback

An event handler, an effect, or a timer runs after composing has ended, so `onClick: () => Dialog(...)` builds nothing. Change a state there, and show the composable while composing.

Your editor offers to read `LocalRouter.current` and its siblings above the handler.

### composable-at-top-level

`remember()` or a composable runs while the file loads, when there is no page yet. Move it into a composable. A value for the whole app needs no `remember()`.

Your editor offers to drop `remember()`.

### loop-without-key

Items of a changing list remember something but have no `key()`. What they remember moves to another item when one is removed.

Your editor offers to wrap the item in `key(item.id, ...)`, and imports `key`.

### state-write-while-composing

`count.value++` in the body of a composable reads and changes the same state, so it runs again without end. Use an event handler or an effect. For a value that follows from others, use a `const` or `derivedStateOf()`.

### lowercase-composable

`counter()` remembers something, but its name does not say that it is a composable. Two calls of it can mix up what they remember. Call it `Counter`, or `rememberCounter` when it returns a value.

Your editor offers the new name, when the function is only used in this file.

### async-composable

Composing cannot wait. Load data in `load()`, in a ViewModel, or in `LaunchedEffect`, and show what is there so far.

Your editor offers to remove `async` when nothing waits.

The offers change what the code does, so `eslint --fix` leaves them alone.

## An exception

Say why, and the line stays as it is, in the linter, in the dev server, and in the build:

```ts
// compose-ignore loop-without-key: the list only grows at the end
for (const line of lines.value) Entry(line);
```

`// eslint-disable-next-line` works too, but only for ESLint.
