---
title: Badge
description: A small number or a dot on the corner of an icon or an avatar, for something new.
components: Badge
looks: badge
---
A `Badge` lies on the corner of what is inside of it. It grows and shrinks when it comes and goes.

::example badge/count

- With nothing in it, or a 0, it is gone. `showZero` keeps the 0.
- Above `max` it shows "99+". Say `max: 999` for another end.
- `invisible` takes it away without changing the number.

## A dot, and other corners

`variant: "dot"` says that there is something new, and not how much. For something round, `overlap: "circular"` puts the badge further inside.

::example badge/places

"start" and "end" in `anchorOrigin` follow the reading direction.

## What screen readers say

They read the number after what it lies on, and nothing for a dot. `contentDescription` says what it means, such as "4 unread messages". On a button with a name of its own, only that name is read, so put the number into it, as in the first example.

## Do and do not

do: Say in words what a dot means, with `contentDescription` or next to it.
do: Take it away once people have seen what is new.
not: Put a badge on everything. Then none of them says anything.
not: Put a button into it. Presses go through to what is below.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
