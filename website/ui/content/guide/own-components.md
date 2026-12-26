---
title: Components of your own
description: The same heights, colors, and distances for the things that only your app has.
---
Compose UI is made of a few functions that you can use too. Each one gives a `Modifier`.

| Function | For |
|---|---|
| `raised()` | What can be pressed |
| `heldDown()` | A key that is on. Put it on top: `raised().overrideWith(isOn ? heldDown() : undefined)` |
| `sunken()` | What takes something in |
| `plate()` | What holds other things |
| `floating()` | What lies above the page |
| `quiet()` | Rows and other things that answer without standing out |
| `tray()`, `trayKey()` | Choices next to each other |

## A key

::example own-components/play

`raised({ color })` finds a side and a text color for any color. `readableOn()`, `edgeOf()`, and `asText()` do the same work alone.

A `<button>` brings the keyboard. For more, such as `loading` or a long press, put the look on a [BasicButton](framework:/components/basic-choices).

## Choices next to each other

::example own-components/tray

## Colors and distances

Use the names, and your component follows every theme, light and dark, and the density:

```ts
const Note = (text: string) => {
  Text(text, { style: Typography.bodySmall, modifier: plate(Colors.warningContainer).color(Colors.onWarningContainer).padding(Spacing.medium) });
};
```

`Colors`, `Typography`, `Shapes`, `Spacing`, `Sizes`, `Elevation`, and `Motion` are all on the page about [tokens](/tokens).

## Another design system

If the look should be another one altogether, leave Compose UI out. The [Basic components](framework:/components/basic-text) of the framework bring the keyboard and what screen readers need, and `defineTheme` makes [a theme of your own](framework:/docs/themes). `defineLooks` gives your components the same `colors`, `parts`, and `components` as here: see [building blocks](framework:/docs/building-blocks). An app that uses only those downloads nothing of Compose UI. `npm create compose-typescript@latest my-app -- --design none` starts that way.

To give your components to others, see [Write a component package](framework:/docs/component-packages).
