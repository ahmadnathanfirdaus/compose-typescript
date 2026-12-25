---
title: Cards, chips, badges
description: Areas that set content apart, small choices, and marks that say something is new.
components: Surface, Card, Badge, BadgedBox, ChipGroup, FilterChip, InputChip, AssistChip, SuggestionChip
---
## Cards

A `Card` is a `Surface` with a column in it. With `onClick` the whole card is a button, and with `href` it is a link. A link cannot contain other links or buttons, so give a card with buttons in it neither of the two.

::example surfaces/cards

Pass a theme color as `color`, and the text color follows: `Colors.primaryContainer` brings `Colors.onPrimaryContainer`. For a color from outside the theme, set `contentColor` as well.

## Chips

A `ChipGroup` is one stop for the Tab key, and the arrow keys move inside it. With `selection: "single"` its filter chips are announced as radio buttons.

::example surfaces/chips

## Badges

A badge without a number is a dot, and one with the number 0 shows nothing. Put the meaning into the name of the button as well, because a badge on its own is only a number.

::example surfaces/badges

## Options

::components
