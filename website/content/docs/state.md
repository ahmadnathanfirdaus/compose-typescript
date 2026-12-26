---
title: State and effects
description: Values that the page follows, how long they live, and code that has to run next to the page.
---
## State

`mutableStateOf()` holds a value in `.value`. Whoever reads it while composing follows it.

```ts
const name = mutableStateOf("Ayu");
name.value = "Budi"; // everything that read name.value runs again
```

In Kotlin, `by` hides the `.value`. TypeScript has nothing like it, so you always write it.

Setting the same value again does nothing. "The same" means the same number or text, or the same object. To compare the contents, pass `structuralEqualityPolicy()` as the second argument.

Changes that happen together lead to one recomposition, a moment later. When a test or an event handler needs the result at once, call `flushSync()`.

### Derived state

`derivedStateOf()` calculates a value from other state. Its readers only run again when the result changes. That is useful when something changes often and you only care about a part of it.

::example concepts/derived

## Remember

A variable inside a composable is made anew on every run. `remember` keeps it for as long as the composable is on the page. With keys in front, it calculates again when one of them changes.

```ts
const Results = (query: string) => {
  const shown = remember(query, () => mutableStateOf(20)); // starts at 20 again for another query
  Button({ onClick: () => { shown.value += 20; } }, () => Text(`Show more than ${shown.value}`));
};
```

### Longer than the composable

| Function | Survives | Holds |
|---|---|---|
| `remember` | recomposition | anything |
| `rememberSaveable` | also a reload, and coming back with the back button | what fits into JSON, and state with such values |
| `retain` | leaving the page and coming back, but not a reload | anything, such as a player or a loaded list |

`rememberSaveable` belongs to one step of the browser history. Opening the same page through a link starts clean. The values are stored in the browser without encryption, so keep passwords in `remember`.

> On an exported page the saved value arrives right after the page has come to life, because the HTML is the same for everyone. An effect may see the initial value first.

### For parts that come and go

`rememberSaveable` lives as long as its place on the page. When one of several tabs is shown at a time, `rememberSaveableStateHolder()` keeps the values of the others under a name each:

```ts
const Sections = (tab: string, content: (tab: string) => void) => {
  const holder = rememberSaveableStateHolder();
  holder.SaveableStateProvider(tab, () => content(tab));
};
```

`holder.removeState(tab)` forgets one of them.

### An element

`rememberElementRef()` gives you the real element, for a library or a method that has no Modifier. It is there in effects and event handlers, and `null` while composing.

```ts
const Search = () => {
  const field = rememberElementRef<HTMLInputElement>();
  Element("input", { ref: field, attrs: { "aria-label": "Search" } });
  Button({ onClick: () => field.current?.focus() }, () => Text("Search"));
};
```

## Effects

Composables only describe the page. Code that does something else, such as listening to an event or loading data, belongs in an effect. Effects run once the page is updated, and never during the HTML export.

### LaunchedEffect

Runs an async function. When a key changes or the composable leaves, the `signal` is aborted. Pass it on to `fetch()`, and check it after every other `await`.

::example concepts/effect

### DisposableEffect

For everything that has to be undone. The function that you return cleans up.

```ts
const WindowWidth = () => {
  const width = remember(() => mutableStateOf(0));
  DisposableEffect(true, () => {
    const update = () => { width.value = innerWidth; };
    update();
    addEventListener("resize", update);
    return () => removeEventListener("resize", update);
  });
  Text(`${width.value} px`);
};
```

An effect needs at least one key. Pass `true` when it should run only once.

### The latest value

An effect that runs for a long time keeps the values from its start. `rememberUpdatedState()` hands it the latest one, without starting it again:

```ts
const Every = (seconds: number, action: () => void) => {
  const latest = rememberUpdatedState(action);
  DisposableEffect(seconds, () => {
    const timer = setInterval(() => latest.value(), seconds * 1000);
    return () => clearInterval(timer);
  });
};
```

### From an event

An event handler is not a composable, so it cannot start an effect. `rememberCoroutineScope()` gives it a scope that is cancelled when the composable leaves.

```ts
const SaveButton = (save: (signal: AbortSignal) => Promise<void>) => {
  const scope = rememberCoroutineScope();
  Button({ onClick: () => scope.launch((signal) => save(signal)) }, () => Text("Save"));
};
```

### Bridges

- `SideEffect()` runs after every composition, to hand state to code outside of the framework.
- `produceState()` is state that an async function fills.
- `snapshotFlow()` turns state into something to loop over with `for await`.
- `collectAsState()` follows a source that has a `subscribe` function or can be looped over.

## CompositionLocal

Some values are needed in many places: the language, a unit, a set of words. A CompositionLocal hands them down without an argument in every call between.

```ts
const LocalUnit = compositionLocalOf(() => "km");

const Distance = (value: number) => Text(`${value} ${LocalUnit.current}`);

const Trip = () => {
  CompositionLocalProvider([LocalUnit.provides("miles")], () => Distance(26));
};
```

When the value changes, only the composables that read it run again. For values that practically never change, `staticCompositionLocalOf()` saves the tracking. A change then runs everything inside the provider.

Use it for things that belong to the surroundings. An argument is easier to follow for everything else.
