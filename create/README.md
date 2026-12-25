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
| `site` | pages that are exported to HTML, with a layout and data that is loaded while building |
| `app` | an app that runs in the browser, with a ViewModel, the layers domain, data, and presentation, and tests |

Nothing is installed or sent. The command only writes files, and never into a folder that already has some.
