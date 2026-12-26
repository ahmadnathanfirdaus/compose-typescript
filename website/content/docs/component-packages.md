---
title: Write a component package
description: From one composable to a package on npm that others can use and change.
---
```bash
npm create compose-typescript@latest my-tags -- --template library
```

This makes a package with one component, a page to try it (`demo/`), tests, types, and a README. The page you are reading builds a small `Tag` in the same shape.

## A composable with options

A package exports functions whose names start with a capital letter. Options come first, content comes last.

```ts src/plain-tag.ts
import { BasicText, Modifier, type WithModifier } from "compose-typescript";

export interface PlainTagProps extends WithModifier {
  /** Default: "gray" */
  color?: string;
}

export const PlainTag = (text: string, { color = "gray", modifier }: PlainTagProps = {}) => {
  const look = Modifier.padding({ horizontal: 10, vertical: 4 }).border(1, color);
  BasicText(text, { modifier: look.overrideWith(modifier) });
};
```

- `modifier` goes to the outermost element. `overrideWith()` lets the caller win in every state. With `then()`, a color from the caller is gone as soon as your own `hover` applies.
- Composables are recognized by their names. One that returns a value is called `remember...`.

## State belongs to the caller

Take a value and an event, and keep nothing that the app wants to know. What only the component cares about, such as what the mouse is over, it remembers by itself. Every call has its own.

```ts src/counter.ts
import { BasicButton, BasicText, Modifier, Row, mutableStateOf, remember, type WithModifier } from "compose-typescript";

export interface CounterProps extends WithModifier {
  label: string;
  value: number;
  onValueChange: (value: number) => void;
}

export const Counter = (p: CounterProps) => {
  const isOver = remember(() => mutableStateOf(false));
  Row({ modifier: p.modifier }, () => {
    BasicButton({
      contentDescription: `${p.label}: ${p.value}`,
      onClick: () => p.onValueChange(p.value + 1),
      modifier: Modifier.on("pointerenter", () => (isOver.value = true)).on("pointerleave", () => (isOver.value = false)),
    }, () => BasicText(isOver.value ? "+1" : p.value));
  });
};
```

## Slots

A slot is a function that draws a part. Pass what it needs to know as an argument, and give it a default.

```ts src/rows.ts
import { BasicText, Column, Row, key, type Content, type WithModifier } from "compose-typescript";

export interface RowState { index: number; isLast: boolean }
export interface RowsProps extends WithModifier {
  items: readonly { id: string; name: string }[];
  header?: Content;
}

const Name = (item: { name: string }, { isLast }: RowState) => BasicText(isLast ? item.name : `${item.name},`);

export const Rows = (p: RowsProps, row: (item: { id: string; name: string }, state: RowState) => void = Name) => {
  Column({ modifier: p.modifier }, () => {
    p.header?.();
    p.items.forEach((item, index) => key(item.id, () => Row(() => row(item, { index, isLast: index === p.items.length - 1 }))));
  });
};
```

`key()` keeps what a row remembers with its item when the list changes.

## Values for everything inside

`CompositionLocal` hands a value down without passing it through every function. Export a composable that provides it, and keep the local itself to yourself.

```ts src/tag-size.ts
import { CompositionLocalProvider, compositionLocalOf, type Content } from "compose-typescript";

export type TagSize = "small" | "large";

/** Not exported from index.ts: `TagGroup` is the way to set it. */
export const LocalTagSize = compositionLocalOf<TagSize>(() => "small");

export const TagGroup = ({ size }: { size: TagSize }, content: Content) => {
  CompositionLocalProvider([LocalTagSize.provides(size)], content);
};
```

For the style and the color of texts there are locals already. `ProvideTextStyle(style, content)` sets the style for every text in a slot.

## Colors and sizes

Make a theme with a `name` of its own. A page adds it by itself when a component uses one of its values.

```ts src/theme.ts
import { defineTheme } from "compose-typescript";

const { theme, ThemeScope } = defineTheme({
  name: "tags",
  colors: { fill: { light: "#dbe7ff", dark: "#23355c" }, ink: { light: "#14264d", dark: "#dbe7ff" } },
  text: { small: { size: "0.8125rem", weight: 600 }, large: { size: "1rem", weight: 600 } },
  space: { small: 4, large: 8 },
  corners: { tag: 6 },
});

export const tagsTheme = theme;
export const TagsThemeScope = ThemeScope;
```

```ts src/tag.ts
import { BasicText, Modifier, type WithModifier } from "compose-typescript";
import { LocalTagSize } from "./tag-size.ts";
import { tagsTheme } from "./theme.ts";

const { colors, corners, space, text } = tagsTheme;
const LOOK = Modifier.background(colors.fill).color(colors.ink).borderRadius(corners.tag);

export const Tag = (label: string, p: WithModifier = {}) => {
  const size = LocalTagSize.current;
  const look = LOOK.padding({ horizontal: 10, vertical: space[size] });
  BasicText(label, { style: text[size], modifier: look.overrideWith(p.modifier) });
};
```

An app changes it as a whole or for a part:

```ts demo/changed.ts
import { copyTheme, createApp } from "compose-typescript";
import { Tag, TagsThemeScope, tagsTheme } from "../src/index.ts";

export const changedApp = () => createApp({
  pages: {},
  themes: [copyTheme(tagsTheme, { colors: { fill: "gold", ink: "black" } })],
});

export const Part = () => TagsThemeScope({ colors: { fill: "black", ink: "white" } }, () => Tag("Sold out"));
```

### On top of Compose UI

If your components should look like those of [Compose UI](ui:/), take [its values](ui:/guide/own-components) and make no theme. Whoever changes the theme of the app then changes yours too. Say in the README that the package needs Compose UI, because an app without it downloads that part as well.

```ts src/ui-tag.ts
import { BasicText, Modifier, type WithModifier } from "compose-typescript";
import { Colors, Shapes, Spacing, Typography } from "compose-typescript/ui";

const LOOK = Modifier.background(Colors.surfaceVariant).color(Colors.onSurface)
  .borderRadius(Shapes.small).padding({ horizontal: Spacing.small, vertical: Spacing.extraSmall });

export const UiTag = (label: string, p: WithModifier = {}) => {
  BasicText(label, { style: Typography.label, modifier: LOOK.overrideWith(p.modifier) });
};
```

## CSS that a Modifier cannot say

`widgetCss()` holds `@keyframes`, `::before`, and the like. Call what it returns while composing: the rules are added once, by the first component that needs them. Start its name, and the names inside, with the name of your package.

```ts src/live-dot.ts
import { Box, Modifier, widgetCss, type WithModifier } from "compose-typescript";

const useLiveCss = widgetCss("tags-live", [
  "@keyframes tags-live{50%{opacity:0.3}}",
  "@media (prefers-reduced-motion:no-preference){[data-tags-live]{animation:tags-live 1.6s infinite}}",
]);

export const LiveDot = ({ label, modifier }: WithModifier & { label: string }) => {
  useLiveCss();
  const look = Modifier.size(10).borderRadius(5).background("crimson").attr("data-tags-live", "").semantics({ role: "img", label });
  Box({ modifier: look.overrideWith(modifier) }, () => {});
};
```

## Modifiers of your own

A package exports a function that returns a chain. Apps write `Modifier.padding(8).then(outlined())`, and leave out what they do not use.

`Modifier.attach()` gets the real element, for observers and gestures. It never runs on the server. `read()` gives the latest value, and the function you return cleans up.

```ts src/modifiers.ts
import { Modifier, type ModifierChain } from "compose-typescript";

export const outlined = (color = "currentColor", width = 1): ModifierChain => Modifier.border(width, color).borderRadius(6);

/** Calls `action` when the Escape key is pressed inside. */
export const onEscape = (action: () => void): ModifierChain =>
  Modifier.attach({
    name: "tags-on-escape",
    value: action,
    setup: (element, read) => {
      const listen = (e: KeyboardEvent) => { if (e.key === "Escape") read()(); };
      element.addEventListener("keydown", listen);
      return () => element.removeEventListener("keydown", listen);
    },
  });
```

Two attachments with the same `name` on one element do not add up: the last one wins. With a `+` at the end of the name, both run.

## Coming from Kotlin

| In Kotlin | Here |
|---|---|
| `fun Modifier.card() = padding(16.dp)` in a library | a function that returns a chain: `Modifier.then(card())` |
| The same in an app | `extendModifier({ card: (m) => m.padding(16) })`, which gives the app its own `Modifier.card()` |
| `fun String.initials()` | a plain function: `initials(name)` |
| `Modifier.composed { }` | a composable that returns a chain, such as `rememberShake()` |
| `Modifier.Node` | `Modifier.attach()` |
| Named arguments and defaults | one object of options: `({ color = "gray", modifier }: TagProps)` |
| `content: @Composable () -> Unit` | `content: Content` |
| `content: @Composable RowScope.() -> Unit` | a function with an argument: `(state: RowState) => void` |
| `MaterialTheme` of your own | `defineTheme()` |
| `internal` | not exported from `src/index.ts` |
| `@Preview` | a page in `demo/` |

```ts src/kotlin.ts
import { BasicText, Modifier, extendModifier, mutableStateOf, remember, type ModifierChain } from "compose-typescript";

/** For a package. */
export const card = (corner = 12): ModifierChain => Modifier.padding(16).borderRadius(corner);

/** For an app: AppModifier.fillMaxWidth().card(4) */
export const AppModifier = extendModifier({ card: (m, corner = 12) => m.padding(16).borderRadius(corner) });

export const initials = (name: string): string => name.split(" ").map((word) => word[0]).join("");

/** Remembers something, so its name starts with "remember". */
export const rememberTurn = (): ModifierChain => {
  const turns = remember(() => mutableStateOf(0));
  return Modifier.rotate(turns.value * 90).clickable(() => turns.value++);
};

export const Example = (name: string) => {
  BasicText(initials(name), { modifier: Modifier.fillMaxWidth().then(card(4)).then(rememberTurn()) });
  BasicText(name, { modifier: AppModifier.fillMaxWidth().card(4) });
};
```

Never add methods to `Modifier` itself in a package. They would appear in every app, and two packages can take the same name.

## Accessibility

- Draw on a [Basic component](/components/basic-choices). `BasicButton`, `BasicRadioGroup`, `BasicDialog`, and the others bring the element, the keyboard, and the focus.
- Every control needs a name. Make `label` an option without a default, so TypeScript asks for it.
- Take all words as options. `"3 of 5"` is right only in English: `describe?: (value: number, max: number) => string`.
- Do not show a state with color alone, and keep the focus ring.
- Put movement inside `@media (prefers-reduced-motion:no-preference)`.

## On the server

Pages are written as HTML before a browser sees them, so a component runs without `document` and `window`.

- Read the page in an effect, in an event handler, or in `Modifier.attach()`.
- The first composition in the browser has to give the same HTML. No dates, random numbers, or sizes of the window while composing.
- `rememberId()` makes ids that are the same on both sides.
- Files may only declare things. Nothing runs while they load, or `"sideEffects": false` is not true.

## Tests

`renderToString()` shows what the server writes, and `renderWithRouter()` puts the component on a page.

```ts tests/tag.test.ts
import { flushSync, mutableStateOf, renderToString } from "compose-typescript";
import { renderWithRouter } from "compose-typescript/testing";
import { expect, test } from "vitest";
import { Counter, Tag, TagGroup } from "../src/index.ts";

test("works on the server, and brings its colors", () => {
  const { html, css } = renderToString(() => TagGroup({ size: "large" }, () => Tag("New")));
  expect(html).toContain("New");
  expect(css).toContain("--tags-colors-fill:");
});

test("tells the app about a press", () => {
  const count = mutableStateOf(0);
  const screen = renderWithRouter(() => Counter({ label: "Likes", value: count.value, onValueChange: (n) => (count.value = n) }));
  screen.container.querySelector("button")!.click();
  flushSync();
  expect([count.value, screen.container.textContent]).toEqual([1, "1"]);
  screen.dispose();
});
```

## What you publish

`src/index.ts` is what people can import:

```ts src/index.ts
export { Counter, type CounterProps } from "./counter.ts";
export { Tag } from "./tag.ts";
export { TagGroup, type TagSize } from "./tag-size.ts";
export { TagsThemeScope, tagsTheme } from "./theme.ts";
```

Publish the JavaScript that `tsc` writes, one file per source file, together with its types.

| What | Why |
|---|---|
| JavaScript, not TypeScript | TypeScript checks `.ts` files of a package with the settings of the app. An app that is stricter than you gets errors in your code |
| No bundler, and nothing minified | The Vite plugin knows composables by name. When `remember` is called `e`, the state of two calls can get mixed up |
| `src` as well | Editors jump from a name to your source |

```json package.json
{
  "type": "module",
  "sideEffects": false,
  "files": ["dist", "src"],
  "exports": { ".": { "types": "./dist/index.d.ts", "default": "./dist/index.js" } },
  "peerDependencies": { "compose-typescript": "^0.2.0" }
}
```

The peer dependency is needed twice: the app brings the one copy of the framework, and the Vite plugin finds your package by it. People who install it have nothing to set up. That is also true for a package that is linked, from a workspace or with `npm link`.

## Before npm publish

1. Fill in `name`, `version`, `description`, `license`, and `repository`.
2. `npm pack` writes the file that people will get. Install it in another project, `npm install ../my-tags/my-tags-0.1.0.tgz`, and look at it with `npm run dev` and after `npm run build`.
3. `npm publish`. For a name like `@you/tags` add `--access public`.

`compose-typescript` is below 1.0, so `^0.2.0` stops before 0.3.0. When a new version is out, test with it and widen the range: `">=0.2.0 <0.4.0"`.
