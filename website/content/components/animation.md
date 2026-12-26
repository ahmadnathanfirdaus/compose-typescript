---
title: Animation
description: Content that comes, goes, and moves. The guide explains how values are animated.
components: ExpandableContent, AnimatedItems, AnimatedVisibility, AnimatedContent, Crossfade, SharedTransitionLayout, PageTransition
---
The background is in the guide about [gestures and transitions](/docs/motion). For people who asked for less motion, these components change at once or keep only a short fade.

## Come and go

The content is removed when the exit animation is over. Until then it cannot be clicked.

::example animation/visibility

## Open and close in place

`ExpandableContent` grows into its place and shrinks out of it, and what is around it moves along. It is what the components of Compose UI use for messages, filters, and steps.

::example animation/expandable

- While it shrinks, it shows what it showed before. So a message can be `null` right away.
- Room between the parts belongs to the content: with `padding`, or with the gap of the `Column` around it. Both shrink too.
- For something that people open themselves, take a [BasicDisclosure](/components/basic-choices#things-that-open). It also works without JavaScript.
- `rememberExpansion()` is the same for an element of your own, such as one inside a table row.

`AnimatedItems` does this for the items of a short list. In a long one, take a `LazyColumn` with `animateItem()`.

```ts
const Tasks = (tasks: { id: number; title: string }[]) => {
  Column({ as: "ul", verticalArrangement: Arrangement.spacedBy(8) }, () => {
    AnimatedItems(tasks, { key: (task) => task.id, as: "li" }, (task) => Text(task.title));
  });
};
```

`animationSpec` says how both move, and `null` switches the animation off.

## From one state to the next

The function gets the state it belongs to. Use that one, and not the current state: the old content is still composed while it leaves.

::example animation/content

## A value that follows

::example animation/spring

## The same thing in two places

An element with the same `key` on both sides moves from the one place to the other.

::example animation/shared

With a `SharedTransitionLayout` around all pages in the layout of the app, this also works between two pages. `PageTransition` fades or slides the rest.

## Options

::components
