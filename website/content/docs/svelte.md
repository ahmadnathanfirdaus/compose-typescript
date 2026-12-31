---
title: Coming from Svelte
description: The same screen in Svelte and Compose TypeScript, and where familiar Svelte ideas fit.
---
## One screen in both frameworks

Both versions start at zero and add one each time you press the button. Use the Svelte example as a component. For Compose TypeScript, use a project with Compose UI from [Getting started](/docs/getting-started) and replace `src/pages/index.ts`.

```text Counter.svelte
<script lang="ts">
  let count = $state(0);
</script>

<div>
  <p>Count: {count}</p>
  <button type="button" onclick={() => count++}>Add one</button>
</div>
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

The script of a component runs once, and its runes keep the rest up to date. A composable has no part that runs once: the whole function runs again when something it reads changes. So what the script made once goes into `remember`, and everything that is calculated just stands there.

## Where familiar ideas fit

| In Svelte | In Compose TypeScript |
|---|---|
| `let count = $state(0)` | `remember(() => mutableStateOf(0))`. Read and write `.value`. |
| `$derived(...)`, `$derived.by(...)` | A `const` in the composable. `remember(() => derivedStateOf(() => ...))` when it is expensive, or changes less often than what it reads. |
| `$effect(...)` | `DisposableEffect(id, () => { ...; return () => { ... }; })` or `LaunchedEffect(id, async ({ signal }) => { ... })`. What it reads has to be named as a key. |
| `$props()`, `export let` | An interface, and `const { max = 10 } = p` |
| `bind:value`, `$bindable()` | Two options, `value` and `onValueChange`. The state stays with the component that holds it. |
| `{#if}`, `{:else}` | `if` and `else`. |
| `{#each items as item (item.id)}` | `for (const item of items) key(item.id, () => ItemRow(item))` |
| `{#snippet row(item)}`, `<slot />` | `row: (item: Item) => void`, or `content: () => void` as the last argument. |
| `writable()`, `readable()`, `$store` | `mutableStateOf()` at the top of a file, and `.value`. For one of a library, `collectAsState()`. |
| `transition:fade`, `in:`, `out:` | `AnimatedVisibility(isOpen, { enter, exit }, content)`. `animate:flip` becomes `AnimatedItems(items, { key }, content)`. |

Read [State and effects](/docs/state), [Composables](/docs/composables), and [Gestures and transitions](/docs/motion) for the details.

## What surprises

State is read with `.value` everywhere: `count.value`, not `count`. The same holds for a state that a composable hands back.

Styles are not a `<style>` block. A chain of `Modifier`, such as `Modifier.padding(16).background(Colors.surface)`, becomes CSS classes. `class:active` becomes `card.then(isActive ? active : undefined)`, and `style:width` becomes `Modifier.style({ width: "40%" })`. See [Modifiers](/docs/styling).

## SvelteKit and `load`

| In SvelteKit | In Compose TypeScript |
|---|---|
| `src/routes/blog/[slug]/+page.svelte` | `src/pages/blog/[slug].ts` |
| `+page.server.ts` with `load` | `load()` in the file of the page |
| `+layout.svelte` | One `layout` in `createApp()`, for all pages |
| `error(404)`, `redirect(303, "/x")` | `notFound()`, `redirect("/x")` |
| `+server.ts` | `src/api/...ts` with `apiRoute({ get: () => ... })` |
| `hooks.server.ts` | `middleware()` in `src/server.ts` |
| `prerender = true`, `ssr = false` | `rendering = "export"`, `rendering = "browser"` |
| `goto()` | `LocalRouter.current`, read while composing, then `router.navigate("/blog")` |

`load` of SvelteKit gets `params` and runs on the server, or at build time. `load()` here does the same: it gets `params`, and with `rendering = "server"` also `cookies` and `request`. It never runs in the browser, so a request that the browser itself makes goes into a `ViewModel`. Read [Pages and data](/docs/pages) for the rest.

## When to stick with Svelte

Keep Svelte when pages have to work without any JavaScript in the download, or when the app lives from a library that exists only for Svelte. Compose TypeScript is an option for a new DOM-based app when your team wants the Compose style of state, layout, and content callbacks.
