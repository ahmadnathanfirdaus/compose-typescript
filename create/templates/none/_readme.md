
## The look

It is all yours. The project uses the framework without a design system, so nobody downloads a look that is not shown.

```text
src/theme.ts        the names and values of the design
src/components/     what the pages are made of
```

1. Change the values in `src/theme.ts`. The names are yours too: rename `ink`, add `warning`, or drop what you do not need. TypeScript shows every place that used a name.
2. Draw the next component on a Basic one. `BasicButton`, `BasicCheckbox`, `BasicTextField`, `BasicDialog`, and the others bring the HTML, the keyboard, the focus, and what screen readers need. You add how it looks.
3. Take colors, sizes, and spacing from `theme`, never as a number in a page. Then `ThemeScope` can change them for a part, and dark mode needs no extra code.

A design system can still be added later: import a component from `compose-typescript/ui` or `compose-typescript/material`, and use it next to yours.
