---
title: Coming from Vue
description: The same screen in Vue and Compose TypeScript, and where familiar Vue ideas fit.
---
## One screen in both frameworks

Both versions start at zero and add one each time you press the button. Use the Vue example as a component. For Compose TypeScript, use a project with Compose UI from [Getting started](/docs/getting-started) and replace `src/pages/index.ts`.

```text Counter.vue
<script setup lang="ts">
import { ref } from "vue";

const count = ref(0);
</script>

<template>
  <div>
    <p>Count: {{ count }}</p>
    <button type="button" @click="count++">Add one</button>
  </div>
</template>
```

```ts src/pages/index.ts
import { Column, mutableStateOf, remember } from "compose-typescript";
import { Button, Text } from "compose-typescript/ui";

const Counter = () => {
  const count = remember(() => mutableStateOf(0));

  Column(() => {
    Text(`Count: ${count.value}`, { as: "p" });
    Button({ onClick: () => count.value++ }, () => Text("Add one"));
  });
};
export default Counter;
```

The `setup` of a component runs once, and its template follows. A composable has no setup: the whole function runs again when something it reads changes. So what `setup` made once goes into `remember`, and everything that the template calculated just stands there.

## Where familiar ideas fit

| In Vue | In Compose TypeScript |
|---|---|
| `ref(0)` | `remember(() => mutableStateOf(0))`. Read and write `.value`, also where a template left it out. |
| `computed(() => ...)` | A `const` in the composable. `remember(() => derivedStateOf(() => ...))` when it is expensive, or changes less often than what it reads. |
| `watch(id, load)` | `LaunchedEffect(id, async ({ signal }) => { ... })`. It runs at the start too. |
| `v-model` on a field | `value: name.value, onValueChange: (text) => { name.value = text; }`. The state stays with the component that holds it. |
| `v-if`, `v-else-if`, `v-else` | `if` and `else`. |
| `v-for="tag in tags" :key="tag.id"` | `for (const tag of tags) key(tag.id, () => TagRow(tag))` |
| `<slot />`, `<slot name="header">` | `content: () => void` as the last argument, or `header?: () => void` |
| `provide()` and `inject()` | `compositionLocalOf()`, `CompositionLocalProvider()`, and `.current`, read while composing. |
| A Pinia store | A `ViewModel` with `rememberViewModel()`. For the whole app, an object with `mutableStateOf()` at the top of a file. |

Read [State and effects](/docs/state) and [ViewModels and layers](/docs/architecture) for the details.

## What surprises

There is no template. A composable is a function that calls other composables, and what the template did with directives is `if`, `for`, and `key()` in that function.

State is read with `.value` everywhere, also where a template left it out: `count.value`, not `count`. The same holds for a state that a composable hands back.

Styles are not a `<style>` block. A chain of `Modifier`, such as `Modifier.padding(16).background(Colors.surface)`, becomes CSS classes. `:class="{ active }"` becomes `base.then(isActive ? active : undefined)`. See [Modifiers](/docs/styling).

## Pages and Nuxt

| In Nuxt or Vue Router | In Compose TypeScript |
|---|---|
| `pages/users/[id].vue` | `src/pages/users/[id].ts`. Every address has a file. |
| `useFetch()`, `useAsyncData()` | `load()` of the page. It runs in the build, or for every request with `rendering = "server"`. |
| `server/api/users.get.ts` | `src/api/users.ts` with `apiRoute({ get: () => ... })` |
| `<RouterLink :to>`, `<NuxtLink>` | `Link({ href }, content)` |
| `middleware/`, `beforeEach()` | `redirect()` in `load()`, or `middleware()` from `compose-typescript/server` |
| `useHead()`, `useSeoMeta()` | `meta` of the page |
| `ssr: false`, `nuxt generate` | `rendering` of the page: `"browser"`, or `"export"` |

An app of Vue Router without Nuxt is made in the browser: `createApp({ rendering: "browser" })`, and it has no `load()`. Read [Pages and data](/docs/pages) for the rest.

## When to stick with Vue

Keep Vue when an existing app depends on a library of components that exists only for Vue, or on many Nuxt modules. Compose TypeScript is an option for a new DOM-based app when your team wants the Compose style of state, layout, and content callbacks.
