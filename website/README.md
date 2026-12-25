# The documentation website

Made with compose-typescript itself and exported to HTML. Every push to `main` that passes the tests is published at https://ahmadnathanfirdaus.github.io/compose-typescript/.

```bash
(cd .. && bun install)   # the framework
bun install              # this site; also links the framework
bun run dev
```

`bun install` runs `scripts/link-framework.mjs`, which links `node_modules/compose-typescript` to the folder above. So a fresh clone needs no `bun link`. With `--ignore-scripts`, run the script by hand.

| Command | |
|---|---|
| `bun run build` | writes `dist`. Set `VITE_SITE_URL=https://...` (without a folder) for canonical addresses and the sitemap; without it they use a placeholder. For a site in a folder add `--base /folder/` |
| `bun run preview` | serves `dist` |
| `bun run test` | builds the site and the project from "Getting started" too, so it takes about ten seconds |
| `bun run typecheck` | |

## Where things are

```text
content/docs/          one Markdown file per guide
content/components/    one per group of components; `components:` at the top lists what is on the page
src/examples/          live examples. The pages run these files and show their text
src/navigation.ts      all pages, in reading order
src/content/           Markdown, code colors, and option tables. Runs while building, never in the browser
src/search/            the index, and finding things in it
plugins/               reads the types of the framework with the TypeScript compiler; makes the search index
```

## Adding something

- **A component in the framework:** add its name to `components:` of a page. A test fails until it is on one. Its options come from the types and their comments.
- **A page:** write the file, and add it to `src/navigation.ts`.
- **An example:** add `src/examples/<group>/<name>.ts` with a default export, a line in `src/examples/index.ts`, and `::example <group>/<name>` in a text. Keep lines below 85 characters, so they fit next to the menu.
- **Code in a text:** give it a file name after the language when it is a whole file. TypeScript checks every piece; names that a piece takes for granted are declared in `tests/snippets/context.d.ts`.

The texts use plain words and short sentences, and only claim what the source or a test shows. Results that a page states are checked in `tests/claims.test.ts`.
