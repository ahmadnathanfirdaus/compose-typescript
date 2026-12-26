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
- The framework and its two design systems, Compose UI (`src/ui/`) and Compose Material (`src/material/`), are three things. The framework has no look and never imports from either. The design systems do not know each other. They import only `src/framework.ts`, `src/building-blocks/index.ts`, and the `index.ts` of other public entries. What they need beyond that becomes public there, with a comment. `tests/border.test.ts` checks every direction.
- Whatever draws a color, border, corner, shadow, icon, spacing, or a text for people belongs to a design system.
- Each folder decides what is public in its own `index.ts`. `src/framework.ts`, which is `compose-typescript`, only forwards.
- Before 1.0 nothing is marked as deprecated: a name that changes is gone in the next `0.x`. It goes into the list of changes, and into `cli/` when a computer can change it.
- `Modifier` methods live in `src/style/modifier/`, one file per topic. Modifiers from other folders are functions that return a chain: `Modifier.padding(8).then(animateContentSize())`.
- Modifiers that need the real element (size observers, gestures, focus) use `Modifier.attach()`, not the caller's `ref`.
- CSS that cannot be an atomic class (`@keyframes`, `::before`) is registered with `widgetCss()` and called while composing. Do not add to `base-css.ts`.
- Compose Material has the names, variants, and default values of Material UI, and no code of it. `MUI` and `Material UI` are marks of others: pages and texts say "like Material UI" at most, and that we do not belong to MUI or Google.
- In Compose UI, colors, corners, durations, distances, and shadows come from `Colors`, `Shapes`, `Motion`, `Spacing`, and `Elevation`, which `src/ui/theme/theme.ts` makes with `defineTheme`. A page adds that theme by itself when it uses one of its variables. A component that uses none calls `useUiTheme()`.
- The framework has three colors that a theme may set: `--k-ring`, `--k-placeholder`, and `--k-link`, from `page` in `defineTheme`. Without a theme they are colors of the system.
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
