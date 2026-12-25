# {{name}}

An app made with [compose-typescript](https://ahmadnathanfirdaus.github.io/compose-typescript/).

| Script | |
|---|---|
| `dev` | shows the app while you work on it |
| `build` | writes the app into `dist`. The host has to answer every address with `index.html` |
| `preview` | serves `dist` |
| `test` | runs the tests |
| `typecheck` | asks TypeScript |

```text
src/
  domain/         models, rules, and what a repository can do. Imports nothing from outside.
  data/           repositories that talk to a server or to storage. Knows domain.
  presentation/   pages, ViewModels, composables. Knows domain, but not data.
  di/             the one place that puts data into presentation
```

`tests/layers.test.ts` fails when a layer imports what it should not know.

The tasks are kept in the browser. To keep them on a server, write another `TaskRepository` with `createHttpClient()` from `compose-typescript/network`, and use it in `src/di/container.ts`. Nothing else changes.
