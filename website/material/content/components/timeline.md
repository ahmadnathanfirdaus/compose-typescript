---
title: Timeline
description: What happened one after the other, along a line with a dot for each moment.
components: Timeline, TimelineItem, TimelineSeparator, TimelineDot, TimelineConnector, TimelineContent, TimelineOppositeContent
looks: timeline, timelineItem, timelineDot, timelineConnector, timelineContent, timelineOppositeContent
---
A `Timeline` is a list in order. Each `TimelineItem` has a dot with a line to the next one, and what happened next to it.

::example timeline/day

## The parts of one moment

| Part | What it is |
|---|---|
| `TimelineOppositeContent` | What is on the other side of the line, such as the time. It comes first, or is left out |
| `TimelineSeparator` | Holds the dot and the line |
| `TimelineDot` | The moment. It can have an icon in it |
| `TimelineConnector` | The line to the next one. The last moment has none |
| `TimelineContent` | What happened |

## On both sides

`position` says on which side of the line the content is: "end", "start", or "alternate", which changes with every item. "alternate-reverse" begins on the other side.

::example timeline/both-sides

Without a `TimelineOppositeContent` the other side stays empty and as wide, so the line is in the middle. Keep the texts short there, because a phone leaves them half of its width.

## Do and do not

do: Say in words what a moment means. The color of a dot is only decoration.
do: Keep one direction: from old to new, or from new to old.
not: Use it for steps that people still have to do. It only shows what happened.

## Colors and parts

These names work in `colors` and `parts` of each component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
