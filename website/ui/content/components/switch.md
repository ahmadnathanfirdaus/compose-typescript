---
title: Switch
description: On or off, for something that takes effect at once.
components: Switch
looks: switch
---
A `Switch` changes a setting right away, without a button to save it.

::example switch/settings

In a form that is sent later, use a [checkbox](/components/checkbox). For something about one thing on the page, such as following a person, use a [toggle button](/components/toggle-button).

It is a checkbox that calls itself a switch. With a `name`, a form sends it while it is on.

`colors.track` is the groove while it is off, and `colors.selected` the one while it is on.

## Keyboard

| Key | What it does |
|---|---|
| Space | Turns it on or off |

Enter does nothing, as in a checkbox.

## Do and do not

do: Name the thing that is on: "Notifications".
do: Switch it off with `enabled: false` when another setting decides about it.
not: Change the label with the state.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-of-component-everywhere).

::looks

## Options

::components
