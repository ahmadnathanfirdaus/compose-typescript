---
title: Dialog
description: A window above the page for a question or a short form that has to be done first.
components: Dialog, DialogTitle, DialogContent, DialogContentText, DialogActions
looks: dialog, dialogTitle, dialogContent, dialogContentText, dialogActions
---
A `Dialog` opens above the page. The focus moves into it, stays there, and goes back when it closes.

::example dialog/question

You keep whether it is open. `onDismissRequest` runs for Escape and for a press outside. Set your state to false there, or ignore it to keep the dialog open.

`role: "alertdialog"` is for a question like this one. Screen readers then read its `DialogContentText` together with the title.

## A form

::example dialog/form

- `maxWidth` is the widest it gets, and `fullWidth` makes it that wide with little in it.
- `fullScreen: { xs: true, sm: false }` covers the screen of a phone.
- The `DialogContent` scrolls when there is too much in it, and the title and the buttons stay. `dividers` draws lines above and below it. With `scroll: "body"` the whole dialog scrolls.

## When it may close

| Option | What it does |
|---|---|
| `dismissOnClickOutside: false` | A press outside does nothing. Escape still works |
| `dismissible: false` | Escape, a press outside, and the back button do nothing, for example while something is being saved |
| `closeOnBack: true` | The back button of a phone closes the dialog in place of leaving the page |

The focus begins at the first control, or at the one with `autofocus`. `initialFocus` chooses another one.

`transition` says how it comes: "fade", "grow", "zoom", or "slide" from the lower edge.

## Keyboard

| Key | What it does |
|---|---|
| Tab | Stays inside |
| Escape | Asks to close it |

## Do and do not

do: Say in the title what will happen, and again on the button: "Throw away", not "OK".
do: Give every dialog a `DialogTitle` or a `contentDescription`. It is its name.
not: Ask before things that can be undone. Do them, and offer "Undo" in a [Snackbar](/components/snackbar).
not: Open a dialog from a dialog.

## Colors and parts

These names work in `colors` and `parts` of each component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
