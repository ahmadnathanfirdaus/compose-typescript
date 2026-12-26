# {{name}}

A website with a design of its own, made with [compose-typescript](https://ahmadnathanfirdaus.github.io/compose-typescript/). It uses the framework without Compose UI, so nobody downloads a look that is not shown.

| Script | |
|---|---|
| `dev` | shows the site while you work on it |
| `build` | writes one HTML file per page into `dist`, for any host of static files |
| `preview` | serves `dist` |
| `typecheck` | asks TypeScript |

```text
src/theme.ts        the names and values of the design
src/components/     what the pages are made of
src/pages/          every file is a page
src/main.ts         starts the site
```

## Make it yours

1. Change the values in `src/theme.ts`. The names are yours too: rename `ink`, add `warning`, or drop what you do not need. TypeScript shows every place that used a name.
2. Draw the next component on a Basic one. `BasicButton`, `BasicCheckbox`, `BasicTextField`, `BasicDialog`, and the others bring the HTML, the keyboard, the focus, and what screen readers need. You add how it looks.
3. Take colors, sizes, and spacing from `theme`, never as a number in a page. Then `ThemeScope` can change them for a part, as the orange box does, and dark mode needs no extra code.

Compose UI can still be added later: import a component from `compose-typescript/ui` and use it next to yours.
