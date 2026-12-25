# compose-typescript

A TypeScript web framework in the style of Jetpack Compose and Kobweb. It outputs HTML and CSS (DOM), not canvas or Wasm.
Status: prototype. Usage is in `README.md`, the plan per phase in `docs/roadmap.md`.

Use bun, not npm. Before calling a change done: `bun run typecheck && bun run test`, then the tests of the apps that link it.

## Code style

- Prefer arrow functions, also for composables and for widgets with several call shapes (`ContainerWidget`).
- Everything is in English: names, comments, error messages, constants, tests, and documentation.
- Identifiers in English, following the names in Compose.
- One file per topic. No catch-all `utils` files.
- Avoid new dependencies. The runtime has none; the plugin only uses `magic-string`.

## Framework rules

- Composables start with a capital letter. Those that return a value start with `remember` or end in `AsState`. The plugin recognizes them by name; exceptions such as `retain` are in `VALUE_NAMES`.
- The plugin does not transform `src/runtime/`. Do not rely on call-site keys there; use `takeChild` / `slotGroup` with explicit keys.
- Composable arguments are evaluated in the parent scope (by value), as in Compose. Do not turn them into thunks.
- Every widget has to work on both hosts. Do not touch `document` or `window` while composing; use an effect or an event handler.
- Hydration has to match the exported HTML exactly. No dates, time zones, or random numbers while composing.
- CSS class names have to be the same on the server and in the browser. The order of `@layer` decides CSS priority.
- Widgets use semantic HTML and work from the keyboard.
- Page data comes from `load()`. The result has to survive JSON, so do not return a `Date` or a class instance.
- Hot reload code must not end up in builds; `tests/build.test.ts` checks that.
- Each folder decides what is public in its own `index.ts`. `src/index.ts` only forwards.
- `Modifier` methods live in `src/style/modifier/`, one file per topic. Modifiers from other folders are functions that return a chain: `Modifier.padding(8).then(animateContentSize())`.
- Modifiers that need the real element (size observers, gestures, focus) use `Modifier.attach()`, not the caller's `ref`.
- CSS that cannot be an atomic class (`@keyframes`, `::before`) is registered with `widgetCss()` and called while composing. Do not add to `base-css.ts`.
- Colors, corners, and durations come from `Colors`, `Shapes`, and `Motion`. `base-css.ts` creates their variables.
- Check for browser features that may be missing, and have a fallback.
- The plugin finds framework files by its own location (`FRAMEWORK` in `plugin/index.js`), not by folder name.

## Rules for apps

- MVVM with three layers: `domain` imports nothing from outside, `data` only knows `domain`, `presentation` does not know `data`.
- ViewModels do not touch elements. Async work goes through `viewModelScope`; check `signal.aborted` after every `await`.

## Known pitfalls

- `stringResource()` only works while composing. In event handlers use `getString(locale, ...)`.
- happy-dom does not know `@layer`, so tests stub `insertRule`. Check CSS changes in a real browser.
- Lambdas passed to composables keep their identity while the values they capture are the same, so the receiver can be skipped. Content that reads plain data (not state) therefore does not refresh just because its parent reran.
- Lambdas that capture a reassigned variable (`let`, `var`, a `for` counter) are not kept. Use `const` to make skipping possible.
- Hot reload cannot tell two identical calls apart. When a third is inserted, they are matched by order.
- Apps link the framework with `bun link`. `file:` copies the files, so changes would not show.
