# Components and themes of your own

## In an app

A component is a function. Its options are one object, its content comes last, and state that the app cares about belongs to the caller.

```ts src/components/quantity.ts
import { Alignment, Arrangement, BasicButton, Modifier, Row, type WithModifier } from "compose-typescript";
import { Colors, Shapes, Text, raised } from "compose-typescript/ui";

export interface QuantityProps extends WithModifier {
  /** What is counted, for screen readers. */
  label: string;
  value: number;
  onValueChange: (value: number) => void;
}

const Step = (sign: "+" | "−", name: string, enabled: boolean, onClick: () => void) => {
  BasicButton({ onClick, enabled, contentDescription: name, modifier: raised().size(36).borderRadius(Shapes.small) }, () => Text(sign));
};

export const Quantity = (p: QuantityProps) => {
  const look = Modifier.padding(4).border(1, Colors.outline).borderRadius(Shapes.medium);
  Row({
    horizontalArrangement: Arrangement.spacedBy(8), verticalAlignment: Alignment.CenterVertically,
    modifier: look.semantics({ role: "group", label: p.label }).overrideWith(p.modifier),
  }, () => {
    Step("−", `Less ${p.label}`, p.value > 0, () => p.onValueChange(p.value - 1));
    Text(p.value, { modifier: Modifier.semantics({ role: "status" }) });
    Step("+", `More ${p.label}`, true, () => p.onValueChange(p.value + 1));
  });
};
```

- `modifier` goes to the outermost element with `overrideWith()`, so the caller wins in every state. `then()` adds, and is not enough here.
- Behavior comes from the `Basic...` components of `compose-typescript`: `BasicButton`, `BasicTextField`, `BasicCheckbox`, `BasicRadioGroup`, `BasicTabs`, `BasicDialog`, `BasicMenu`, `BasicTooltip`, `BasicTable`, and more. They bring the element, the keyboard, and the focus, and take a `modifier` for the look. Do not build a button from a `Box` with `clickable()`.
- With Compose UI, `raised()`, `sunken()`, `plate()`, `floating()`, and `quiet()` give the look of its own components. With Material, `Paper` is the surface, `Modifier.then(ripple())` the wave of a press, and `Shadows` and `Shape` are its values.
- A slot is a function: `row: (item: Item, state: RowState) => void`. Slots that may be left out: `header?: Content`, called with `p.header?.()`.
- What only the component cares about, such as what is under the pointer, it keeps with `remember`.
- Any other element: `Element("video", { attrs: { src }, on: { ended: onEnd } })`.
- CSS that no `Modifier` can say (`@keyframes`, `::before`): `const useMyCss = widgetCss("my-dot", ["@keyframes my-dot{...}", "[data-my-dot]{animation:...}"])` at the top of the file, and `useMyCss()` while composing.
- The real element, for an observer: `Modifier.attach({ name, value, setup: (element, read) => { ...; return cleanUp; } })`.
- Shortcuts for an app: `export const Modifier = extendModifier({ card: (m) => m.padding(16).borderRadius(12) })`.

## A theme of your own

Without a design system, or next to one. Each value becomes a CSS variable, and follows dark mode by itself.

```ts src/theme.ts
import { defineTheme, mix } from "compose-typescript";

export const { theme, ThemeScope } = defineTheme({
  name: "shop",
  colors: {
    paper: { light: "#fff", dark: "#111" },
    ink: { light: "#111", dark: "#eee" },
    soft: (t) => mix(t.colors.ink, 8, t.colors.paper),
  },
  fonts: { text: "system-ui, sans-serif" },
  text: { title: { font: "text", size: "clamp(1.5rem, 4vw, 2.5rem)", weight: 700, line: 1.2 } },
  space: { s: 8, m: 16 },
  corners: { card: 12 },
  page: { background: "paper", color: "ink" },
});
```

`createApp({ theme })`, or `createApp({ theme: composeUiTheme(), themes: [theme] })` next to Compose UI. Use `theme.colors.ink` and `theme.space.m` in a `Modifier`, and `style: theme.text.title` in a `BasicText`.

## A package

`npm create compose-typescript@latest my-tags -- --template library` makes one with a page to try it, tests, and types.

- `compose-typescript` is a peer dependency, and `src/index.ts` says what is public.
- Colors come from `defineTheme` with a `name` of its own, or from Compose UI, which the README then has to say. Export the theme and its `ThemeScope`, so an app can change it with `copyTheme(tagsTheme, { colors: { fill: "gold" } })` in `themes`.
- Names in `widgetCss()` and `Modifier.attach()` begin with the name of the package.
- Publish JavaScript made by `tsc`, not a bundle: the composables have to keep their names. The script `prepack` of the template does it.
- For a whole design system: `defineLooks` and what is below the Basic components, in `references/api/building-blocks.md`.
