---
title: Text
description: Plain text, mixed paragraphs, and lists. The tag gives the meaning, and the style gives the look.
components: Text, RichText, BulletList, NumberedList, ListItem
---
`Text` makes a `<span>` unless you say otherwise. Search engines and screen readers go by the tag, so set `as` for headings and paragraphs: `Text("Prices", { as: "h2", style: Typography.headline })`.

## Styles

`Typography` has thirteen styles, from `displayLarge` to `labelSmall`. The large ones shrink on narrow screens by themselves.

::example text/styles

## A paragraph with parts

`Text` holds one string. For a sentence with a link or a strong word in it, put the parts in a `RichText`, which is one paragraph.

::example text/rich

## Lists

The same `ListItem` is a simple item or a whole row. As soon as it gets a slot such as `leading` or `supporting`, or something to do on a click, it becomes a row of at least 48 px.

::example text/lists

## Options

::components
