---
title: Snackbar
description: A short message at the edge of the screen about something that was just done.
components: Snackbar, SnackbarContent
looks: snackbar, snackbarContent
---
A `Snackbar` shows one message at a time, and can offer to take back what was done.

::example snackbar/undo

Put one `Snackbar` into the layout, and keep its `SnackbarHostState` in a ViewModel or in `remember`. Then call `show()` with a text, or with a text and an action.

- A message goes after 5 seconds. `show(message, 8000)` takes another time.
- One with an action stays until people use it, close it, or another message comes. Give it a `dismissLabel`, which adds a button that closes it.
- A new message takes the place of the one before.
- While the pointer or the focus is on it, a message stays.

## Where it is, and what it looks like

`anchorOrigin` says where on the screen it is. On a phone it is as wide as the screen. With content, it shows something else, such as an [Alert](/components/alert).

::example snackbar/alert

`SnackbarContent` is the dark bar by itself, for a place of your own.

## Keyboard

| Key | What it does |
|---|---|
| Tab | Goes to the action and to the button that closes it |

Screen readers read the message and leave the focus where it is.

## Do and do not

do: Do the thing at once and offer "Undo", in place of asking first.
do: Keep it to one short sentence.
not: Say something important only here. It is gone after a while.
not: Put more than one action into it.

## Colors and parts

These names work in `colors` and `parts` of each component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
