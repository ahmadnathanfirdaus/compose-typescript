---
title: Carousel
description: Items in a row to swipe through, and the dots for pages that are swiped.
components: Carousel, PagerIndicator
looks: carousel, pagerIndicator
---
A list that scrolls sideways and stops at its items, so it can be swiped before any script has run. The buttons and the dots are for people with a mouse or a keyboard.

::example carousel/week

- `variant: "multi-browse"` and `"hero"` cut items to size. Give them content that fills any width.
- With `autoplay` it goes on by itself. It waits while the pointer or the focus is on it, and does not start for people who asked for less motion.
- With many items it shows numbers in place of dots.

A `PagerIndicator` draws dots for a [HorizontalPager](framework:/components/lists), which shows one page at a time.

## Keyboard

| Key | What it does |
|---|---|
| Tab | Goes to the items, the buttons, and the dots |
| Arrow keys, Home, End | Scroll the items |

## Do and do not

do: Let the next item look in from the side, so people see that there is more.
not: Hide something important on the third place. Few people get there.
not: Use it for things to compare. A [Grid](framework:/components/layout) shows them all.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-of-component-everywhere).

::looks

## Options

::components
