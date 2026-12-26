---
title: Modifiers and theme
description: Size, color, and behavior are added with a chain of methods. The result is CSS, and most of it is written before the page is sent.
---
## Modifier

`Modifier` is the start of a chain. Every method gives a new chain, so a part can be kept in a constant and used again.

::example concepts/modifiers

Numbers mean pixels. A text is any CSS value: `Modifier.width("50%")`.

### What there is

| Topic | Methods |
|---|---|
| Size | `width`, `height`, `size`, `widthIn`, `heightIn`, `fillMaxWidth`, `fillMaxHeight`, `weight`, `aspectRatio` |
| Space | `padding`, `margin` |
| Look | `background`, `color`, `border`, `borderRadius`, `shadow`, `alpha`, `clip`, `blur`, `transition` |
| Place | `align`, `offset`, `position`, `zIndex`, `gridSpan`, `verticalScroll`, `horizontalScroll` |
| Behavior | `clickable`, `focusable`, `hover`, `focus`, `active`, `graphicsLayer` |
| Meaning | `semantics`, `id`, `testTag`, `attr` |

Gestures and other code that listens are functions, because methods are part of every app and these are not: `Modifier.padding(8).then(draggable({ onDelta }))`.

`keepFocusInside()` is such a function too, for a list or a card whose items can go away. When the button that has the focus disappears, what took its place gets the focus, so people who use the keyboard do not start over at the top of the page.

When a method is missing, `css()` takes any CSS property.

### The order does not matter

In Compose, every modifier wraps the ones after it. Here all of them end up on one HTML element. So `padding(16).background(red)` and `background(red).padding(16)` are the same, and the color is always behind the padding. If you need separate layers, wrap the element in a `Box`.

When two parts of a chain set the same property, the later one wins.

### Screen widths and states

`sm`, `md`, `lg`, and `xl` apply from 640, 768, 1024, and 1280 px on, unless `createApp({ breakpoints })` says otherwise. `hover`, `focus`, and `active` apply in that state. They cannot be nested.

```ts
const title = Modifier.padding(16).md((m) => m.padding(32)).hover((m) => m.color(Colors.primary));
```

This is CSS, so exported HTML is right on every screen without a script. `visibleIn({ from: "md" })` shows something at some widths only.

### More states
`disabled`, `checked`, `indeterminate`, `selected`, `expanded`, `invalid`, `focusWithin`, and `dark` work like `hover`. When two set the same property, the later one in this list wins: widths, dark, hover, focus, active, expanded, checked, indeterminate, selected, invalid, focusWithin, disabled.

### Modifiers of your own
```ts
export const Modifier = extendModifier({ card: (m, corner = 12) => m.padding(16).borderRadius(corner) });
```
Give a parameter without a default its type, and `m` too: `tinted: (m: ModifierChain, color: string) => m.background(color)`.

## How it becomes CSS

Every declaration becomes one small class, such as `.k1a2b { padding-left: 16px }`. Two elements with the same padding share the class. A page is sent with the rules that it uses, inside the HTML.

Values that change on every frame would make a new class each time. Use `Modifier.style()` for them, or `graphicsLayer()` with a function, which writes to the element without running a composable.

```ts
const Lifted = (isSelected: boolean) => {
  const lift = animateFloatAsState(isSelected ? -8 : 0);
  Box({ modifier: Modifier.graphicsLayer(() => ({ translationY: lift.value })) }, () => Text("Card"));
};
```

Keyframes and pseudo-elements cannot be a class of one declaration. Register them once with `widgetCss()`, and call the result while composing:

```ts
const useNoteCss = widgetCss("note", ['[data-note]::before{content:"Note: ";font-weight:700}']);

const Note = (text: string) => {
  useNoteCss();
  Text(text, { modifier: Modifier.attr("data-note", "") });
};
```

## Theme

The components of `compose-typescript/ui` have a theme. It comes along by itself. `composeUiTheme()` gives it other values, for `createApp({ theme })`. You write what differs from the default.

```ts
import { composeUiTheme } from "compose-typescript/ui";

export const theme = composeUiTheme({
  fonts: { body: "Charter, serif" },
  colors: {
    primary: { light: "#0b6b4a", dark: "#74d3a8" },
    background: { light: "#fbfcfb", dark: "#101513" },
  },
  corners: { medium: 6 },
});
```

In your composables, use the names and not the values: `Colors.primary`, `Shapes.medium`, `Motion.fast`, `Typography.title`. The names are CSS variables, so changing the theme does not run any composable.

Twelve colors are the base. Others, such as `Colors.primaryContainer` or `Colors.surfaceContainer`, are mixed from them unless you set them. The framework does not check the contrast of your colors.

### Light and dark

The page follows the device. `setColorMode("dark")` overrides that and remembers it, and `rememberColorMode()` tells what was chosen. A line of script in the page sets it before the first paint, so nothing flashes.

### For a part of the page

`ComposeUiTheme` takes the same options and applies them to what is inside. With `mode: "dark"` a part is dark on a light page. There is an example on the page about [providers](/components/composition).

## A theme of your own
`defineTheme` gives names to the values of your app. Each one becomes a CSS variable, so a change runs no composable.

```ts
export const { theme, ThemeScope } = defineTheme({
  colors: {
    paper: { light: "#fff", dark: "#111" },
    ink: { light: "#111", dark: "#eee" },
    soft: (t) => mix(t.colors.ink, 8, t.colors.paper),
  },
  fonts: { text: { family: "Inter", files: [inter], fallback: "sans-serif" } },
  text: { title: { font: "text", size: "clamp(1.5rem, 4vw, 2.5rem)", weight: 700, line: 1.2 } },
  space: { s: 8, m: 16 },
  groups: { widths: { page: 960 } },
  page: { background: "paper", color: "ink" },
});
createApp({ pages, theme });
```

Numbers mean px, and milliseconds in `motion`. Write a text for a number without a unit: `layers: { top: "10" }`.
`page` says how the page looks where nothing else is said. With `ring`, `placeholder`, and `link` it also sets the colors of the focus, of empty fields, and of links. `moreContrast` holds values for people who asked their device for more contrast.
Two themes on one page need a different `name`.

### Other values inside
```ts
import { ThemeScope } from "./theme.ts";

ThemeScope({ mode: "dark", colors: { paper: "navy" } }, () => Hero());
```
Dialogs, menus, and tooltips opened inside follow it. It takes no room. Inside a paragraph or a table pass `as: "span"` or `as: "tbody"`.

### Fonts
`import inter from "./inter.woff2?font"` reads the weights and sizes of the file. Text shows at once in a font of the device that is stretched to the same width, so nothing jumps. For several subsets, give each file its `unicodeRange`: a page asks early only for those it has letters for.

### Plain tags
`globalStyles: { a: { color: theme.colors.ink }, "::selection": { background: "gold" } }`. Every Modifier wins from them.
