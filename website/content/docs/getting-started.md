---
title: Getting started
description: One command starts a project. This page also shows what is in it, file by file.
---
> These pages describe version 0.2.0, which is not on npm yet. npm has 0.1.1, where every component is imported from `compose-typescript`. The commands below give you that version until 0.2.0 is out.

You need [Node](https://nodejs.org) 22.12 or newer.

```bash
npm create compose-typescript@latest
```

It asks for a folder, what you want to make, and which design system you want to use. Then it says what to do next.

| `--template` | What you get |
|---|---|
| `site` | a website: pages that are exported to HTML, with a layout, and data that is loaded while building |
| `app` | an app that runs in the browser, with a [ViewModel and layers](/docs/architecture), and tests |
| `library` | a [package of components](/docs/component-packages) for others, with a page to try them, and tests |

| `--design` | What it looks like |
|---|---|
| `compose-ui` | [Compose UI](ui:/), where height says what can be pressed |
| `material` | [Compose Material](material:/), the components of Material Design |
| `none` | a design of your own: a theme, and components drawn on the [Basic ones](/components/basic-choices). Nothing of a design system is downloaded |

`npm create compose-typescript@latest my-app -- --template app --design material` answers everything in advance. With other tools it is `bun create compose-typescript`, `pnpm create compose-typescript`, or `npx create-compose-typescript`.

The rest of this page makes a smaller project by hand, to show what each file is for. It takes seven of them.

## The files

Make an empty folder with a folder `src/pages` in it, and add these files.

```json package.json
{
  "name": "hello",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "typecheck": "tsc -p tsconfig.json"
  },
  "dependencies": {
    "compose-typescript": "^0.2.0"
  },
  "devDependencies": {
    "typescript": "^7.1.2",
    "vite": "^8.4.6"
  }
}
```

The Vite plugin does the work of the Compose compiler, and writes the HTML when you build.

```ts vite.config.ts
import composeTs from "compose-typescript/vite";
import { defineConfig } from "vite";

export default defineConfig({ plugins: [composeTs()] });
```

`allowImportingTsExtensions` lets files import each other with `.ts` at the end, as the examples here do.

```json tsconfig.json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "lib": ["ES2023", "DOM", "DOM.Iterable"],
    "types": ["vite/client"],
    "strict": true,
    "noEmit": true,
    "skipLibCheck": true,
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true
  },
  "include": ["src"]
}
```

The build looks for `<div id="app"></div>` and puts the page there, so write it exactly like this.

```html index.html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <title>Hello</title>
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
```

`src/main.ts` starts the app. The export is not decoration: the build imports this file to find out which pages there are.

```ts src/main.ts
import { createApp } from "compose-typescript";

export default createApp({
  pages: import.meta.glob("./pages/**/*.ts"),
});
```

Every file in `src/pages` is a page. This one becomes `/`. `Column` and `Link` belong to the framework. `Button` and `Text` come from [Compose UI](ui:/), one of the two design systems that come with it. The other one is [Compose Material](material:/), and you can [do without both](/components/basic-choices).

```ts src/pages/index.ts
import { Arrangement, Column, Link, Modifier, mutableStateOf, remember } from "compose-typescript";
import { Button, Text, Typography } from "compose-typescript/ui";

export const meta = { title: "Hello", description: "A first page." };

const HomePage = () => {
  const count = remember(() => mutableStateOf(0));

  Column({ as: "main", modifier: Modifier.padding(24), verticalArrangement: Arrangement.spacedBy(16) }, () => {
    Text("Hello", { as: "h1", style: Typography.headline });
    Text(`Pressed ${count.value} times`);
    Button({ onClick: () => count.value++ }, () => Text("Add one"));
    Link({ href: "/notes" }, () => Text("Notes"));
  });
};
export default HomePage;
```

The builds do not belong in git.

```text .gitignore
node_modules
dist
dist-server
```

## Run it

```bash
npm install
npm run dev
```

Open the address that Vite prints. Press the button a few times, then change a text in `src/pages/index.ts` and save. The new text appears, and the number stays.

## A page with data

`load()` runs on the server: in the dev server now, and once while building. It never reaches the browser, so it can read files or use a secret key.

```ts src/pages/notes.ts
import { Link, key, type PageProps } from "compose-typescript";
import { BulletList, ListItem, Text, Typography } from "compose-typescript/ui";

export const load = async () => [
  { id: 1, text: "Buy rice" },
  { id: 2, text: "Water the fern" },
];

export const meta = { title: "Notes" };

const NotesPage = ({ data }: PageProps<typeof load>) => {
  Text("Notes", { as: "h1", style: Typography.headline });
  BulletList(() => {
    for (const note of data) key(note.id, () => ListItem(() => Text(note.text)));
  });
  Link({ href: "/" }, () => Text("Back"));
};
export default NotesPage;
```

`PageProps<typeof load>` gives `data` the type of what `load()` returns.

## Build it

```bash
npm run typecheck
npm run build
npm run preview
```

The folder `dist` now has one `index.html` per page, with the text of the page in it, and a `404.html`. Any host for static files can serve it. `npm run preview` serves it on your computer.

## Where to go next

- [Composables](/docs/composables) explains how these functions become a page, and what the compiler expects of you.
- [Pages and data](/docs/pages) has layouts, addresses with parts that change, and the title of a page.
- [Compose UI](ui:/) and [Compose Material](material:/) show the components with a look, and how to change them.
- Do you know Compose? Then [the list of differences](/docs/compose) saves you some surprises.
