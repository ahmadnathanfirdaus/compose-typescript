---
title: Floating action button
description: The main action of a page, floating above it. Round with an icon, or longer with words.
components: Fab
looks: fab
---
A `Fab` is for the one thing that most people came to do, such as writing something new.

::example floating-action-button/place

Its place comes from the modifier. On a page that is mostly this, in a corner of the window:

```ts
Fab(
  { color: "primary", contentDescription: "Write", modifier: Modifier.position("fixed").css({ right: "16px", bottom: "16px" }) },
  () => SvgIcon("M11 4h2v7h7v2h-7v7h-2v-7H4v-2h7z"),
);
```

Leave room below the last line of the page, or the button covers it.

## Sizes and words

`variant: "extended"` has words next to the icon. A round one needs a `contentDescription`, and TypeScript asks for it.

::example floating-action-button/sizes

With `href` it is a link, and with `loading` it waits, as a [Button](/components/button) does. To let it come and go, put it into a [Zoom](/components/transitions).

## Keyboard

| Key | What it does |
|---|---|
| Enter, Space | Presses the button |
| Enter | Follows it, when it has an `href` |

## Do and do not

do: Use an icon that everybody knows, or add words.
not: Put two of them on one page. Only one thing can be the main one.
not: Use it for something that cannot be undone, such as deleting.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
