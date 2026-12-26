---
title: Segmented button
description: Two to five short choices next to each other, for one or for several of them.
components: SingleChoiceSegmentedButtonRow, MultiChoiceSegmentedButtonRow, SegmentedButton
looks: segmentedButtonRow, segmentedButton
---
Keys in one tray. What is chosen stands out, and the rest lies flat.

::example segmented-button/choices

Use it for two to five choices of one or two words. For more of them, or for longer words, use a [select](/components/select) or a [radio group](/components/radio-group). To switch between parts of a page, use [tabs](/components/tabs).

A check mark shows what is chosen. `icon` replaces it.

## Keyboard

| Key | What it does |
|---|---|
| Tab | Goes to the row, and then out of it |
| Arrow keys, Home, End | Go to another choice. In a single choice row they choose it too |
| Space, Enter | Choose, where several are possible |

## Do and do not

do: Give the row a `label` that says what is chosen, such as "View".
not: Use it for actions such as "Copy" and "Paste". Those are a [button group](/components/button-group).

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-of-component-everywhere).

::looks

## Options

::components
