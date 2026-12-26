---
title: Radio group
description: One of a few choices, with all of them in view.
components: RadioGroup
looks: radioGroup
---
All choices are in view, so people can compare them. It works best with two to six.

::example radio-group/size

For more choices, use a [select](/components/select). For two to five short words in a toolbar, use a [segmented button](/components/segmented-button).

`parts.options` holds the choices. The second group above puts one on each line with it.

## Keyboard

| Key | What it does |
|---|---|
| Tab | Goes to the chosen one, and then out of the group |
| Arrow keys | Choose the next or the one before |
| Space | Chooses, when nothing was chosen yet |

## Do and do not

do: Choose the most usual one beforehand, unless people should think about it.
do: Offer "None of these" when that can be true. Nobody can take a choice back.
not: Use it for yes or no. That is a [checkbox](/components/checkbox).

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-of-component-everywhere).

::looks

## Options

::components
