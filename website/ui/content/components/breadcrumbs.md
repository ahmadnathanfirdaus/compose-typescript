---
title: Breadcrumbs
description: The way from the start page to this one, on one line.
components: Breadcrumbs
looks: breadcrumbs
---
Where people are on the site, and the way back up. The last step has no `href`, because it is this page.

::example breadcrumbs/shop

It stays on one line. On a narrow screen the steps in the middle go behind a button, and the start and the end stay.

For places next to each other, use [tabs](/components/tabs) or a [navigation bar](/components/navigation-bar).

## From the address

```ts
const Path = (names: Record<string, string>, product: string) => {
  const items = rememberRouteBreadcrumbs(({ path, isCurrent }) => (isCurrent ? product : (names[path] ?? null)));
  Breadcrumbs({ items });
};
```

Return `null` for a part of the address that has no page.

`label` and `moreLabel` are English until you change them. Search engines are told about the steps, unless `structuredData` is `false`.

## Keyboard

| Key | What it does |
|---|---|
| Tab | Goes from one step to the next |
| Enter | Opens it, or shows the hidden steps |

## Do and do not

do: Use the same words as the titles of those pages.
not: Use it on a site with only one level.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-of-component-everywhere).

::looks

## Options

::components
