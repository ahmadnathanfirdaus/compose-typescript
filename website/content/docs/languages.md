---
title: Languages
description: Every language has its own addresses and its own file with texts. A missing translation is an error in TypeScript.
---
## Addresses

```ts
createApp({
  pages: import.meta.glob("./pages/**/*.ts"),
  i18n: { locales: ["id", "en"] },
});
```

The first language has no prefix. Here `/projects` is Indonesian and `/en/projects` is English. Every page is exported once per language, and the pages tell search engines about each other.

`Link({ href: "/projects" })` stays in the language of the page. To switch, pass `locale: "en"`. `rememberLocale()` gives the language, and `load()` gets it as `locale`.

## Texts

Put the texts of each language into a JSON file.

```json src/resources/values-en/strings.json
{
  "projects_title": "Projects",
  "projects_greeting": "Hello, %s",
  "projects_count": { "one": "%d project", "other": "%d projects" },
  "projects_steps": ["Survey", "Design", "Build"]
}
```

```ts src/resources/strings.ts
import { createStringResources } from "compose-typescript";
import en from "./values-en/strings.json";
import id from "./values/strings.json";

export const { stringResource, pluralStringResource, stringArrayResource, getString } =
  createStringResources({ default: id, translations: { en } });
```

A key that is missing in a translation is a type error. The same goes for plural forms: English needs `one` and `other`, Indonesian only needs `other`, and Russian needs four.

```ts
const Title = (count: number) => {
  Text(stringResource("projects_title"), { as: "h1" });
  Text(pluralStringResource("projects_count", count));
};
```

`stringResource()` follows the language of the page, so it only works while composing. In an event handler, use `getString(locale, "projects_title")`.

Placeholders work as on Android: `%s` and `%d` in order, and `%1$s` by number, for languages with another order of words.

## Words of the components

The components bring almost no words of their own, because the framework does not know your language. Many ask for labels, and TypeScript or a clear error tells you which. For the ones that are used everywhere, give the words once, around the layout:

```ts
const Words = (content: () => void) => {
  CompositionLocalProvider([
    LocalLoadingLabels.provides({
      loading: stringResource("loading"),
      failed: stringResource("failed"),
      retry: stringResource("retry"),
    }),
  ], content);
};
```

`LocalDateLabels` and `LocalDataTableLabels` work the same way. The video and audio players are an exception: they have English words, which you replace with `labels`.

## Numbers and dates

`Intl` of the browser formats numbers. Pass the language of the page, and not the one of the device, or the exported HTML and the browser may differ. For dates, use `formatDate()` from [compose-typescript/date](/docs/dates).
