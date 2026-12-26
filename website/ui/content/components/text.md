---
title: Text
description: Plain text with a style, and a paragraph with links and bold words in it.
components: Text, RichText
---
`Text` makes a `<span>` unless you say otherwise. Search engines and screen readers go by the tag, so set `as` for headings and paragraphs: `Text("Prices", { as: "h2", style: Typography.headline })`.

## Styles

`Typography` has thirteen styles, from `displayLarge` to `labelSmall`. The large ones shrink on narrow screens by themselves. [Tokens](/tokens#text) shows all of them.

::example text/styles

## A paragraph with parts

`Text` holds one string. For a sentence with a link or a strong word in it, put the parts into a `RichText`, which is one paragraph.

::example text/rich

`ProvideTextStyle({ fontWeight: 700 }, content)` sets a style for everything inside that brings none of its own.

## Do and do not

do: Choose the tag by its meaning and the style by its look. An `h2` can be small.
do: Keep one `h1` per page, and do not skip a level.
not: Make text smaller than `labelSmall`, which is 13 px.
not: Use the accent for a heading. It says that something can be pressed.

## Options

::components
