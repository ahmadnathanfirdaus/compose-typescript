---
title: Empty state
description: Says why there is nothing here yet, and what to do about it.
components: EmptyState
looks: emptyState
---
Says why there is nothing here, and what can be done.

::example empty-state/inbox

Pass it as `empty` to a [DataTable](/components/data-table), an [infinite list](/components/infinite-list), or [UiStateContent](/components/ui-state).

- `picture` takes the place of `icon`, for a drawing of your own.
- `size: "small"` is for a place inside of something else, such as a card.
- `titleAs: "h1"` is for a page that is empty as a whole.

## Do and do not

do: Tell a new account from a search without results. The first needs a button to begin, and the second a way to clear the search.
do: Offer one button, or two at most.
not: Write only "No data". It does not say whether something is wrong.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-of-component-everywhere).

::looks

## Options

::components
