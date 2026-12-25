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

`sm`, `md`, `lg`, and `xl` apply from 640, 768, 1024, and 1280 px on. `hover`, `focus`, and `active` apply in that state. They cannot be nested.

```ts
const title = Modifier.padding(16).md((m) => m.padding(32)).hover((m) => m.color(Colors.primary));
```

This is CSS, so exported HTML is right on every screen without a script. `visibleIn({ from: "md" })` shows something at some widths only.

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

`createApp({ theme })` sets colors, fonts, corners, and speeds. You give what differs from the default.

```ts
import type { Theme } from "compose-typescript";

export const theme: Theme = {
  fontFamily: "Charter, serif",
  light: { primary: "#0b6b4a", background: "#fbfcfb" },
  dark: { primary: "#74d3a8", background: "#101513" },
  shapes: { medium: "6px" },
};
```

In your composables, use the names and not the values: `Colors.primary`, `Shapes.medium`, `Motion.fast`, `Typography.title`. The names are CSS variables, so changing the theme does not run any composable.

Twelve colors are the base. Others, such as `Colors.primaryContainer` or `Colors.surfaceContainer`, are mixed from them unless you set them. The framework does not check the contrast of your colors.

### Light and dark

The page follows the device. `setColorMode("dark")` overrides that and remembers it, and `rememberColorMode()` tells what was chosen. A line of script in the page sets it before the first paint, so nothing flashes.

### For a part of the page

`MaterialTheme` takes the same options and applies them to what is inside. There is an example on the page about [providers](/components/composition).
