---
title: Tooltip and popup
description: A few words about a button, a longer hint, and a box with anything in it.
components: Tooltip, RichTooltip, Popup
looks: tooltip, richTooltip, popup
---
A `Tooltip` shows a few words on hover, on keyboard focus, and after a long press. A `RichTooltip` has a title and buttons. A `Popup` opens with a click and holds whatever you put in it.

::example tooltip/hints

People on phones rarely find a tooltip, so nothing they need may be only there.

Put a `Popup` into a `Box` together with what it belongs to, or pass `anchor`. With `focus: "dialog"` the focus moves into it, for a popup with controls. `focus: "none"` is for one that only informs.

For actions, use a [menu](/components/menu). For a hint about a field, use its `supportingText`.

## Keyboard

| Key | What it does |
|---|---|
| Tab | Shows the tooltip of a button that gets the focus |
| Escape | Hides it, or closes the popup |

## Do and do not

do: Put a tooltip on every button with only an icon.
not: Repeat the words that are on the button already.
not: Put a tooltip on something that cannot have the focus. Nobody can open it with the keyboard.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-of-component-everywhere).

::looks

## Options

::components
