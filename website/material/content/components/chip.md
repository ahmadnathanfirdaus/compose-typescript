---
title: Chip
description: A tag, a state, or a person in a small shape, which can be pressed or taken away.
components: Chip
looks: chip
---
A `Chip` stands for one small thing: a tag, a state, somebody in a list.

::example chip/kinds

What it is on the page follows from its options:

| With | It is |
|---|---|
| Only a `label` | Text |
| `onClick` | A button |
| `href` | A link |
| `onDelete` | Whatever it was, with a button next to it that takes it away |

For something that people come to do, take a [Button](/components/button).

## Chips that can be taken away

`onDelete` adds the button, and `deleteLabel` is its name. While you develop, a chip without that name is an error.

::example chip/removable

When a chip goes, the focus moves to the next one, so people can go on with the keyboard. After the last one, give the focus to something else yourself.

Remove the chip from your list in `onDelete`. It does not go by itself.

A theme can name the button for all chips at once:

```ts
materialTheme({ components: { chip: { deleteLabel: (label) => `Remove ${label}` } } });
```

## Keyboard

| Key | What it does |
|---|---|
| Tab | Goes to the chip when it can be pressed, and to its delete button |
| Enter, Space | Presses the one with the focus. A chip that is a link takes Enter |
| Delete, Backspace | Takes the chip away, while the focus is in it |

## Do and do not

do: Keep the label to one or two words. It is cut off where there is no room.
do: Say what is removed: "Remove Ana", not "Remove".
not: Let the color alone tell the state. Say it in the label.
not: Use a chip as the main button of a page.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
