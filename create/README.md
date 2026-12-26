# create-compose-typescript

Starts a project with [compose-typescript](https://github.com/ahmadnathanfirdaus/compose-typescript), a web framework written like Jetpack Compose.

```bash
npm create compose-typescript@latest
```

It asks for a folder and a template. To answer in advance:

```bash
npm create compose-typescript@latest my-app -- --template app
bun create compose-typescript my-app --template app
npx create-compose-typescript my-app --template app
```

| Template | What you get |
|---|---|
| `site` | pages with Compose UI that are exported to HTML, with a layout and data that is loaded while building |
| `app` | an app with Compose UI that runs in the browser, with a ViewModel, the layers domain, data, and presentation, and tests |
| `plain` | pages with a design of your own: a theme, and components drawn on the Basic ones. Nothing of Compose UI is downloaded |
| `library` | a package with a component for other people's apps, with a page to try it, tests, types, and a README, ready for npm |

Nothing is installed or sent. The command only writes files, and never into a folder that already has some.
