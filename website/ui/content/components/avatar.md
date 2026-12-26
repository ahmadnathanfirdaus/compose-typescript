---
title: Avatar
description: Somebody as a small round picture, and a group of people with a number for the rest.
components: Avatar, AvatarGroup
looks: avatar, avatarGroup
---
Without a picture it shows initials, and without a name a person. The color is always the same for a name.

::example avatar/people

- `size` is a name or a number of px: `extraSmall` 24, `small` 32, `medium` 40, `large` 56, `extraLarge` 96. It grows with the text size.
- `status` puts a dot in the corner, and screen readers say it.
- The rings of a group take `Colors.surface`. On another background, set `colors.border`.
- `onMoreClick` makes a button of the "+3".

An avatar lies flat, because pressing it does nothing. For the menu of an account, put it into an [IconButton](/components/button).

## Do and do not

do: Pass `decorative: true` when the name stands next to it. Screen readers would say it twice.
not: Show a group of faces when the names matter. Use a [list](/components/list).

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-of-component-everywhere).

::looks

## Options

::components
