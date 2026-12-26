---
title: Breadcrumbs
description: Where people are on the site, and the way back up, on one line that gets shorter where there is no room.
components: Breadcrumbs
looks: breadcrumbs
---
Shows the way from the start page to the open one. The last step has no `href`, because people are there already.

::example breadcrumbs/path

## Long ways

More steps than `maxItems`, 8 by default, are shortened. `itemsBeforeCollapse` and `itemsAfterCollapse` say how many stay at both ends. A button with three dots stands for the others and shows them.

The same happens where the line has no room, whatever `maxItems` says. All steps stay in the HTML, so search engines find them.

## From the address

`rememberRouteBreadcrumbs()` makes the steps from the address. Return null for a step that has no page:

```ts
const NAMES: Record<string, string> = { "/": "Start", "/things": "Things" };

const Path = (thing: string) => {
  Breadcrumbs({ items: rememberRouteBreadcrumbs(({ path, isCurrent }) => (isCurrent ? thing : NAMES[path] ?? null)) });
};
```

With content, it draws each step itself, such as one with an icon: `Breadcrumbs({ items }, (item) => Typography(item.label))`.

Search engines get the steps as data too. `structuredData: false` leaves that out, for a second one on the same page.

## Keyboard

| Key | What it does |
|---|---|
| Tab | Goes through the links and the button with the dots |
| Enter | Follows a link, or shows all steps. The focus goes to the first of the new ones |

## Do and do not

do: Use the same words as the title of each page.
not: Use them on a site with two levels. The menu says it already.
not: Show the way that people came. The back button of the browser does that.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
