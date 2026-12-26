---
title: Modifiers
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

When a part has to be made in another way on phones, and not only look different, ask in code: `rememberIsScreenFrom("md")`, or `rememberMediaQuery("(orientation: portrait)")` for any other question. The server knows no screen, so exported HTML has the answer `false`, and the browser corrects it when the page is there. A second argument changes the first answer.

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

A theme gives names to colors, text styles, and spaces, so a Modifier says `theme.colors.ink` and not `"#111"`. [Themes](/docs/themes) has the details.
