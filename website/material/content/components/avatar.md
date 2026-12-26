---
title: Avatar
description: Somebody or something as a small picture, two letters, or an icon, alone or in a group.
components: Avatar, AvatarGroup
looks: avatar, avatarGroup
---
An `Avatar` shows a picture, and what you put inside for as long as there is none.

::example avatar/kinds

## What it shows

| You give | It shows |
|---|---|
| `src` | The picture. Until it is there, and when it cannot be loaded, the content, or the first letter of `contentDescription` |
| Content without `src` | The content: letters in `Typography`, or an icon in `SvgIcon` |
| Neither | The outline of a person |

It is 40 px large. `modifier: Modifier.size(64)` makes another size. `variant` changes the corners: "circular", "rounded", or "square".

## Its name

`contentDescription` says who or what it is, and screen readers read it like the words of a picture. Where the name stands next to it already, such as in a row of a list, pass `""`, and the avatar is skipped.

## Several people

`AvatarGroup` takes the people as `items`, and your content draws one of them. When there are more than `max`, the last place says how many are left.

::example avatar/group

- `max` counts all places, that of the "+3" included. It is 5 when you say nothing.
- `total` is for a list of which you only have the first ones, such as from a server.
- `surplusLabel` says for screen readers what the "+3" means.

## Do and do not

do: Put the most important people first. The others may be behind the number.
do: Give avatars with letters a `container` color. Letters on the usual light gray are hard to read.
do: Give each picture a `contentDescription`, or `""` next to the name.
not: Use two letters as the only way to find somebody. Many people have the same ones.
not: Set `priority` for avatars in a list. It is for the one at the top of a page.

## Colors and parts

These names work in `colors` and `parts` of each component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
