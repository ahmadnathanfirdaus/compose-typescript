---
title: Building blocks
description: What the Basic components are made of, for people who write a design system of their own.
---
A look of your own does not need this page. A [Basic component](/components/basic-choices) with a Modifier is shorter, and brings the element, the keyboard, and the focus.

`compose-typescript/building-blocks` is one level below. Compose UI is made with it. Take it when a Basic component cannot be arranged the way you need.

| For | Names |
|---|---|
| The look of a design system | `defineLooks`, `lookModifier`, `Look`, `tweenFromTheme` |
| Options and content in one call | `splitArgs`, `ContainerWidget`, `textCss` |
| Buttons | `emitButton`, `emitLoadingLabel`, `pressReset`, `pressedState` |
| Text fields | `TextInput`, `isTextEntry` |
| Sliders | `rememberRangeControl`, `fractionOf`, `turnedArrows` |
| Dialogs and sheets | `ModalSurface`, `rememberPresence`, `lockPageScroll`, `addBackEntry`, `dragsSheet`, `measureSheet` |
| Menus, popups, tooltips | `MenuSurface`, `PopupSurface`, `TooltipSurface`, `rememberSubMenu`, `holdFocus`, `closeWhenLeft` |
| Fields with suggestions | `rememberCombobox`, `ComboboxState` |
| Long lists | `LazyRows`, `lazyAttachment`, `rowPlacer`, `flowPlacer` |
| Tables and calendars | `rememberDataTableLabels`, `FormValue` |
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

## A design system of your own

`defineTheme` holds the values, and `defineLooks` lets people change your components in the same way everywhere: with `colors`, `parts`, `shape`, `textStyle`, and `contentPadding`, on one component or for all of them in the theme.

```ts
import { BasicButton, Element, Modifier, copyTheme, defineTheme, type Content, type WithModifier } from "compose-typescript";
import { defineLooks, lookModifier, type Look } from "compose-typescript/building-blocks";

const { theme, ThemeScope, useTheme } = defineTheme({ name: "shop", colors: { key: "#1d4f8c", onKey: "#fff" }, corners: { key: 8 } });

/** What can be changed about a button: its colors, and the elements inside. */
export interface ShopButtonLook extends Look<"container" | "content", "icon"> {}
/** One name for every kind of component. */
export interface ShopLooks { button: ShopButtonLook }
const { lookFor, provideLooks, keepLooks } = defineLooks<ShopLooks>(useTheme);

export interface ShopButtonProps extends WithModifier, ShopButtonLook { onClick: () => void; icon?: Content }
export const ShopButton = (props: ShopButtonProps, content: Content): void => {
  const p = { ...props, ...lookFor("button", props) };
  const { colors = {}, parts = {} } = p;
  const look = Modifier.background(colors.container ?? theme.colors.key).color(colors.content ?? theme.colors.onKey).borderRadius(theme.corners.key);
  BasicButton({ onClick: p.onClick, modifier: look.overrideWith(lookModifier(p)).overrideWith(p.modifier) }, () => {
    if (p.icon) Element("span", { modifier: parts.icon }, p.icon);
    content();
  });
};

type Components = { components?: Partial<ShopLooks> };
/** For a part of a page. */
export const ShopTheme = ({ components, ...changes }: Parameters<typeof ThemeScope>[0] & Components, content: Content): void =>
  ThemeScope(changes, () => provideLooks(components, content));
/** For a whole app: createApp({ theme: shopTheme({ components: { button: { shape: 0 } } }) }). */
export const shopTheme = ({ components, ...changes }: Parameters<typeof copyTheme<typeof theme>>[1] & Components = {}) =>
  keepLooks(copyTheme(theme, changes), components);
```

- What the app says comes first, then the theme around the component, then the component itself. `modifier` comes last and always wins.
- One color can change while the others stay. The same goes for parts and text styles.
- `ShopLooks` can have more options of a component, such as `variant`. What a theme says about them counts where nobody gives them.
- Every call of `defineLooks` keeps its looks to itself. Two design systems on one page do not mix, also when both have a `button`.
- In a package with many files, let every component add its own name: `declare module "./looks.ts" { interface ShopLooks { button: ShopButtonLook } }`.
- `tweenFromTheme({ duration: theme.motion.fast, easing: theme.motion.standard })` is an `animationSpec` with the speed of your theme.

## Rules for composables that others use

- They have to work without `document`. Read the page in an effect or an event handler.
- Exported HTML and the first composition in the browser have to be the same. `rememberMounted()` is `false` in both.
- CSS that cannot be a class, such as `@keyframes`, goes through `widgetCss()`.
- Colors come from a theme. Make it with [defineTheme](/docs/themes) and a `name` of its own. A page then adds it as soon as something uses one of its values.

[Write a component package](/docs/component-packages) shows a package from start to end. The names on this page can change more often than the rest of the framework.
