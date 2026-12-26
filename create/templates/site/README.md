# {{name}}

A website made with [compose-typescript](https://ahmadnathanfirdaus.github.io/compose-typescript/).

| Script | |
|---|---|
| `dev` | shows the site while you work on it |
| `build` | writes one HTML file per page into `dist`, for any host of static files |
| `preview` | serves `dist` |
| `typecheck` | asks TypeScript |

```text
src/main.ts       starts the site
src/layout.ts     what is around every page
src/theme.ts      colors, text, and distances
src/pages/        every file is a page; [slug].ts stands for many
src/data/         where the pages get their data while building
```

With `site: { name, url }` in `createApp()`, the build also writes a sitemap and the canonical address of every page.
