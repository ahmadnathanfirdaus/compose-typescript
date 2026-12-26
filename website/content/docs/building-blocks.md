---
title: Building blocks
description: What the Basic components are made of, for people who write a design system of their own.
---
A look of your own does not need this page. A [Basic component](/components/basic-choices) with a Modifier is shorter, and brings the element, the keyboard, and the focus.

`compose-typescript/building-blocks` is one level below. Compose UI is made with it. Take it when a Basic component cannot be arranged the way you need.

| For | Names |
|---|---|
| Options and content in one call | `splitArgs`, `ContainerWidget`, `textCss` |
| Buttons | `emitButton`, `emitLoadingLabel`, `pressReset`, `pressedState` |
| Text fields | `TextInput`, `isTextEntry` |
| Sliders | `rememberRangeControl`, `fractionOf`, `turnedArrows` |
| Dialogs and sheets | `ModalSurface`, `rememberPresence`, `lockPageScroll`, `addBackEntry`, `dragsSheet`, `measureSheet` |
| Menus, popups, tooltips | `MenuSurface`, `PopupSurface`, `TooltipSurface`, `rememberSubMenu`, `holdFocus`, `closeWhenLeft` |
| Fields with suggestions | `rememberCombobox`, `ComboboxState` |
| Long lists | `LazyRows`, `lazyAttachment`, `rowPlacer`, `flowPlacer` |
| Screen readers and contrast themes | `announce`, `forcedShape`, `useForcedColors` |

## A button from its parts

```ts
import { Modifier, type Content } from "compose-typescript";
import { emitButton, type PressProps } from "compose-typescript/building-blocks";

const LOOK = Modifier.padding({ horizontal: 16, vertical: 10 }).background("black").color("white").borderRadius(6);

export const PlainButton = (p: PressProps, content: Content) => emitButton(p, LOOK.overrideWith(p.modifier), content);
```

`emitButton` writes the `<button>`, ignores presses while `loading`, and keeps the focus. What is yours is the look.

`overrideWith()` lets the caller win in every state. With `then()`, the color that somebody gives would be gone as soon as the pointer is over the button.

## Rules for composables that others use

- They have to work without `document`. Read the page in an effect or an event handler.
- Exported HTML and the first composition in the browser have to be the same. `rememberMounted()` is `false` in both.
- CSS that cannot be a class, such as `@keyframes`, goes through `widgetCss()`.
- Colors come from a theme. Make it with [defineTheme](/docs/themes) and a `name` of its own. A page then adds it as soon as something uses one of its values.

[Write a component package](/docs/component-packages) shows a package from start to end. The names on this page can change more often than the rest of the framework.
