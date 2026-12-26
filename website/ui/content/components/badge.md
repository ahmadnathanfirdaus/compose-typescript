---
title: Badge
description: A small number or a dot that says something is new.
components: Badge, BadgedBox
looks: badge
---
A `Badge` with a `count` shows a number, and without one a dot. `BadgedBox` puts it on the corner of an icon.

::example badge/counts

- A count of 0 shows nothing.
- Above `max`, which is 99, it shows "99+".
- For a word such as "Paid", use an [AssistChip](/components/chip) without `onClick`.

It lies flat, because it cannot be pressed.

## Do and do not

do: Put the meaning into the name of the button too: "Notifications, 3 new". A badge alone is only a number.
do: Take the badge away once people have seen what is new.
not: Show a badge for things that nobody has to look at.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-of-component-everywhere).

::looks

## Options

::components
