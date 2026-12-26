---
title: Transitions
description: Fade, Grow, Zoom, Slide, and Collapse: how something comes onto the page, and how it leaves.
components: Fade, Grow, Zoom, Slide, Collapse
---
Each of them takes whether it is open first, and the content second. What is closed leaves the page when the animation is over.

::example transitions/four

| Name | What it does | For |
|---|---|---|
| `Fade` | Gets visible | Something that takes no attention |
| `Grow` | Gets visible and a little larger, from `transformOrigin` | Something that opens next to a button |
| `Zoom` | Grows out of nothing | A [floating button](/components/floating-action-button) |
| `Slide` | Comes from an edge of the window, or of its `container` | Something at that edge |
| `Collapse` | Makes room for itself | More text below a button |

`direction` of `Slide` is where it moves to while it comes in: "up" comes from the bottom.

## Making room

`Collapse` pushes away what is below it, and lets it come back. While it shrinks, nobody can reach it with Tab. Then it leaves the page too, so state inside of it begins anew.

::example transitions/collapse

Say on the button whether it is open, with `aria-expanded`. `orientation: "horizontal"` gets narrower in place of lower.

## How fast

The speed comes from the theme. `timeout` changes it for one, in milliseconds, or for each way: `{ enter: 300, exit: 100 }`. With "auto", `Grow` and `Collapse` take longer for something higher. For `Grow` that is the default.

For people who asked their device for less motion, the times of the theme are 0.

## The element around it

A transition is an element of its own around the content. Give it the `modifier` when a size or a place belongs to the outer one:

```ts
Fade(isOpen.value, () => Paper(() => Typography("Hello")), { modifier: Modifier.position("absolute") });
```

`AnimatedVisibility` of the framework has more ways to move, and can join several of them. See [Animation](framework:/components/animation).

## Do and do not

do: Use one kind of movement for one kind of thing.
do: Keep it short. The times of the theme are below 400 milliseconds.
not: Move something only because it can. People wait for it every time.
not: Set `timeout` in many places. Change `motion` in the [theme](/guide/theme#the-rest).

## Options

::components
