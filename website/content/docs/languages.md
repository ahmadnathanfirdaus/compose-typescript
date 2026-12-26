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

## One language per visitor

Written as above, the texts of all languages come along with the code. With an `import()`, a language is only downloaded by those who read it:

```ts src/resources/strings.ts
import { createStringResources } from "compose-typescript";
import id from "./values/strings.json";

export const { stringResource, pluralStringResource, stringArrayResource, getString } =
  createStringResources({ default: id, translations: { en: () => import("./values-en/strings.json") } });
```

Nothing else changes. A page waits for its texts as it waits for its code, and the exported HTML names both, so they arrive together. Visitors of the first language wait for nothing more, because its texts stay in the code. TypeScript still tells you what is not translated.

With two languages and few texts this saves little. It pays off with many languages, or long texts.

In a test, or to use `getString()` in a language that no page has been shown in, wait for the texts first: `await loadTranslations("en")`.

## Inside and outside of composables

`stringResource()` follows the language of the page, so it only works while composing. In an event handler, use `getString(locale, "projects_title")`.

Placeholders work as on Android: `%s` and `%d` in order, and `%1$s` by number, for languages with another order of words.

## Words of the components

The components of Compose UI bring few words of their own, because nobody knows your language. Those they have are English, and can be replaced. Many ask for labels, and TypeScript or a clear error tells you which. For the ones that are used everywhere, give the words once, around the layout:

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

The guide of Compose UI has [the whole list](ui:/guide/words).

## Numbers and dates

`Intl` of the browser formats numbers. Pass the language of the page, and not the one of the device, or the exported HTML and the browser may differ. For dates, use `formatDate()` from [compose-typescript/date](/docs/dates).
