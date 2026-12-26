---
title: Skeleton
description: Gray shapes in the size of what is coming, so nothing jumps when it arrives.
components: Skeleton, SkeletonText, SkeletonAvatar, SkeletonListItem, SkeletonCard, SkeletonTable
looks: skeleton, skeletonCard
---
Shapes in the size of what is coming. The page does not move when it arrives.

::example skeleton/shapes

`Skeleton({ width, height })` is any other shape. For a table with known columns, use `Table({ loading: true })`.

Show them through [UiStateContent](/components/ui-state) or the `loading` of a list. Those wait 300 ms first, and tell screen readers that something is loading. The shapes alone say nothing to them.

For an action such as "Save", use the `loading` of the [button](/components/button).

## Do and do not

do: Copy the size of the real thing, line by line.
not: Draw more rows than usually arrive.
not: Show a skeleton where nothing may come. That is an [empty state](/components/empty-state).

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-of-component-everywhere).

::looks

## Options

::components
