---
title: Typography
description: Text in the thirteen styles of Material Design, and links inside of it.
components: Typography, Link
looks: typography, link
---
`Typography` shows a text in one of the styles of the theme. Without a `variant` it is `body1`, a paragraph.

::example typography/styles

## Style and meaning

The variant says what a text looks like, and `as` what it is. Search engines and screen readers go by the second one:

```ts
Typography("Prices", { variant: "h5", as: "h2" });
```

`h1` to `h6` are headings of that level by themselves, `subtitle1` and `subtitle2` are an `<h6>`, and `body1` and `body2` a `<p>`. The headings of a page have to follow each other without a gap, so say `as` where the look and the level differ.

Inside of a button, a chip, or a tab, `Typography("Save")` takes the style of that component and is a `<span>`.

## A paragraph with links

With content in place of a text, it is one paragraph. What is inside takes over its style.

::example typography/article

`Link` goes to a page with `href`. Without one it is a button that looks like a link.

## Do and do not

do: Keep one `h1` per page, and choose the variant that fits its size.
do: Use `color: "textSecondary"` for what matters less, before you make it smaller.
not: Set `underline: "none"` for a link in a text. Not everybody can see that it has another color.
not: Use `h1` and `h2` on small screens as they come. They are 96 and 60 px high, so give the theme `text: { h1: { size: "clamp(2.5rem, 8vw, 6rem)" } }`.

## Colors and parts

These names work in `colors` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
