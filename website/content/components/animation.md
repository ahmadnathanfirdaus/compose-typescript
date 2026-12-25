---
title: Animation
description: Content that comes, goes, and moves. The guide explains how values are animated.
components: AnimatedVisibility, AnimatedContent, Crossfade, SharedTransitionLayout, PageTransition
---
The background is in the guide about [gestures and transitions](/docs/motion). For people who asked for less motion, these components change at once or keep only a short fade.

## Come and go

The content is removed when the exit animation is over. Until then it cannot be clicked.

::example animation/visibility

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
