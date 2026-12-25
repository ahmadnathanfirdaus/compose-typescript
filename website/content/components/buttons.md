---
title: Buttons and links
description: Things people press. A button does something on this page, and a link goes to another one.
components: Button, IconButton, LinkButton, Link, ToggleButton, IconToggleButton, SingleChoiceSegmentedButtonRow, MultiChoiceSegmentedButtonRow, SegmentedButton, ButtonGroup, SplitButton, FloatingActionButton, ExtendedFloatingActionButton
---
`Button` is a real `<button>`, and `LinkButton` is a real `<a>` that looks like one. The difference matters to people who open links in a new tab, and to screen readers. `Link` is the plain version, for text.

## Five looks

Use one filled button per screen, for the thing most people came to do. The others step back in this order: tonal, outlined, text. An elevated button is for places where the background is a picture.

::example buttons/variants

An icon has no name that a screen reader could say, so `IconButton` asks for a `contentDescription`. TypeScript reports it when you forget.

## While something runs

`loading` puts a spinner in place of the text. The button keeps its size, so the layout stays still, and it ignores presses, so nothing is sent twice.

::example buttons/loading

## On and off, one of several

A `ToggleButton` stays pressed. Keep its text the same in both states: assistive technology already says whether it is on, and "Following, pressed" would say it twice.

::example buttons/toggles

## Buttons that belong together

::example buttons/groups

In an app, the floating button goes into the `floatingActionButton` slot of a [Scaffold](/components/scaffold), which keeps it above the bottom bar.

## Options

::components
