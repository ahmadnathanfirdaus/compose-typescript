# The documentation

Three sites, made with compose-typescript itself and exported to HTML:

| | Published at | |
|---|---|---|
| The framework | https://ahmadnathanfirdaus.github.io/compose-typescript/ | this folder |
| Compose UI, a design system | https://ahmadnathanfirdaus.github.io/compose-typescript/ui/ | `ui/` |
| Compose Material, the other one | https://ahmadnathanfirdaus.github.io/compose-typescript/material/ | `material/` |

They are one project with one `package.json` and one set of tests. Everything they have in common is in `shared/`. Every push to `main` that passes the tests is published.

```bash
(cd .. && bun install)   # the framework
bun install              # all sites; also links the framework
bun run dev              # the framework, http://localhost:5173
bun run dev:ui           # Compose UI, http://localhost:5174/ui/
bun run dev:material     # Compose Material, http://localhost:5175/material/
```

With their servers running, a link from one site to the other leads to the other server.

`bun install` runs `scripts/link-framework.mjs`, which links `node_modules/compose-typescript` to the folder above. So a fresh clone needs no `bun link`. With `--ignore-scripts`, run the script by hand.

| Command | |
|---|---|
| `bun run build` | writes all sites into `dist`, the design systems in `dist/ui` and `dist/material`. Set `VITE_SITE_URL=https://...` (without a folder) for canonical addresses and the sitemaps; without it they use a placeholder. For a site in a folder add `--base /folder/` |
| `bun run preview` | serves `dist` |
| `bun run test` | builds all sites and the projects from two of the guides too, so it takes about half a minute |
| `bun run typecheck` | |

## Where things are

```text
content/docs/             guides about the framework, one Markdown file each
content/components/       its components, and pages that say where the others went
src/                      navigation, layout, theme, start page, and live examples of the framework
ui/content/guide/         guides about Compose UI
ui/content/components/    one file per component or small family
ui/src/                   the same as src/ for Compose UI, and its pages that are made of code:
  tokens/                   reads the values from the theme
  theme-lab/                the page to try a theme
  look-words.ts             what every color and part is, in words
material/                 the same for Compose Material
shared/                   articles, code, option tables, and search of all sites, drawn with the framework alone
  compose-ui/               the frame of the framework and of Compose UI, drawn with Compose UI
  theme-lab/                what both pages to try a theme share
plugins/                  reads the types of the framework with the TypeScript compiler; makes the search index
```

## Adding something

- **A component:** add its name to `components:` at the top of a page, on the site of its design system when it has a look. A test fails until it is on exactly one page. Components of Compose Material whose page is still missing are listed in `tests/components.test.ts`; take a name out when its page is there. Its options come from the types and their comments.
- **What a theme can change about it:** add its name in a theme to `looks:`, such as `textField`. The table comes from the types. A name that means something special here gets its words in `src/look-words.ts` of the site; a test says which are missing.
- **A page:** write the file, and add it to `src/navigation.ts` of its site.
- **An example:** add `src/examples/<group>/<name>.ts` with a default export, a line in `src/examples/index.ts`, and `::example <group>/<name>` in a text. Keep lines below 85 characters, so they fit next to the menu.
- **Code in a text:** give it a file name after the language when it is a whole file. TypeScript checks every piece; names that a piece takes for granted are declared in `tests/snippets/context.d.ts`.
- **A link to another site:** `[Button](ui:/components/button)`, `[Button](material:/components/button)`, or `[Forms](framework:/docs/forms)`. In code, `SiteLink` takes the same addresses.
- **What to do and what not:** lines that start with `do: ` and `not: `.

**Names:** both design systems have a `Button`. On a page, a name is the one of its site, and then the one of the framework. The search of the framework finds everything, and that of a design system its own pages and the framework.

Pages in `content/components/` with `isMoved` keep the addresses of 0.1 working. With the name of a component behind the `#`, they lead on to its new page. Do not delete them.

The headings of `content/docs/eslint.md` are the names of the rules, because each rule links to its heading.

The texts use plain words and short sentences, and only claim what the source or a test shows. Results that a page states are checked in `tests/claims.test.ts`.
