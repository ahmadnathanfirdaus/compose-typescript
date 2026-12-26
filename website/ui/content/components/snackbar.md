---
title: Snackbar
description: A short message about something that was done, with a way to undo it.
components: SnackbarHost
looks: snackbar
---
One short message at the bottom, about something that was just done.

::example snackbar/undo

Keep a `SnackbarHostState` in a ViewModel or in `remember`, and call `show()` with a text, or with a text and an action. Put one `SnackbarHost` into the layout. In a [Scaffold](/components/scaffold), pass it as `snackbarHost` with `modifier: ScaffoldDefaults.snackbar`, and messages stay above the bottom bar.

- A message goes after 5 seconds. One with an action stays until it is used, closed, or replaced, because nobody can tell how long somebody needs to reach the button.
- A new message replaces the one before.
- `modifier` is for the layer around it and decides where on the screen it is. Everything else is for the message.

For something that needs an answer, use a [dialog](/components/dialog). For something that is wrong in a form, show it at the field.

## Keyboard

| Key | What it does |
|---|---|
| Tab | Goes to the action and to the button that closes it |

Screen readers read the message, without moving the focus.

## Do and do not

do: Offer "Undo" and do the thing at once, in place of asking first.
not: Say something important only here. It is gone after a while.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-of-component-everywhere).

::looks

## Options

::components
