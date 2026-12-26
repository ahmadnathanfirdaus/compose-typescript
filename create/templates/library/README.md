# {{name}}

A rating with stars, for [compose-typescript](https://ahmadnathanfirdaus.github.io/compose-typescript/).

```bash
npm install {{name}}
```

```ts
import { mutableStateOf, remember } from "compose-typescript";
import { Rating } from "{{name}}";

const Review = () => {
  const stars = remember(() => mutableStateOf(0));
  Rating({ label: "Your rating", value: stars.value, onValueChange: (value) => (stars.value = value) });
};
```

| | |
|---|---|
| `max` | how many stars, 5 without it |
| `enabled` | `false` shows the value and takes no input |
| `describe` | the name of each star for screen readers, for pages in another language |
| `modifier` | for the element around all stars |
| second argument | draws something else in place of a star |
| `ratingTheme`, `RatingThemeScope` | other colors, for the app or for a part of a page |

## Working on it

| Script | |
|---|---|
| `dev` | shows `demo/`, a page with every way to use the package |
| `test` | runs the tests |
| `typecheck` | asks TypeScript |
| `build` | writes `dist`, the JavaScript and the types that people install |
| `build:demo` | writes the page as HTML into `dist-demo` |

- **Names stay as they are.** Composables are recognized by their names, so the package is not bundled or minified. TypeScript writes one JavaScript file for each source file, and the app of the user does the rest.
- **`compose-typescript` is a peer dependency.** The app brings it, so there is one copy. The Vite plugin also finds packages with composables by it.
- **`sideEffects: false`** lets apps leave out what they do not use. Files may only declare things: no `document`, no `window`, and nothing that runs while a file loads.

## Publishing

1. Set `name`, `version`, `description`, `license`, and `repository` in `package.json`, and add the text of the license.
2. `npm pack --dry-run` lists what people will get: `dist`, `src`, this file, and `package.json`.
3. `npm publish`, or `npm publish --access public` for a name like `@you/rating`. It builds `dist` first.
