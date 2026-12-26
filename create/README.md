# create-compose-typescript

Starts a project with [compose-typescript](https://github.com/ahmadnathanfirdaus/compose-typescript), a web framework written like Jetpack Compose.

```bash
npm create compose-typescript@latest
```

It asks for a folder, what you want to make, and which design system you want to use. To answer in advance:

```bash
npm create compose-typescript@latest my-app -- --template app --design material
bun create compose-typescript my-app --template app --design material
npx create-compose-typescript my-app --template app --design material
```

| `--template` | What you get |
|---|---|
| `site` | a website: pages that are exported to HTML, with a layout, and data that is loaded while building |
| `app` | an app that runs in the browser, with a ViewModel, the layers domain, data, and presentation, and tests |
| `library` | a package of components for others, with a page to try them, and tests |

| `--design` | What it looks like |
|---|---|
| `compose-ui` | Compose UI, where height says what can be pressed |
| `material` | Compose Material, the components of Material Design |
| `none` | a design of your own: a theme, and components drawn on the Basic ones. Nothing of a design system is downloaded |

A package of components has a theme of its own, so it takes no `--design`. Where nobody can answer, as in a script, you get a website with Compose UI.

Nothing is installed or sent. The command only writes files, and never into a folder that already has some.
