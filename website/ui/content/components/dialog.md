---
title: Dialog
description: A window above the page, for a question or a short task that comes first.
components: AlertDialog, Dialog, FullScreenDialog, Drawer
looks: alertDialog, dialog, fullScreenDialog, drawer
---
All of them are built on the `<dialog>` element. The focus stays inside, the page behind cannot be reached, and the focus goes back when it closes.

You decide whether it is open. `onDismissRequest` runs for Escape, a click outside, and the back button. Set your state to closed there, or ignore the request to keep it open.

## A question

`AlertDialog` asks before something happens. The focus starts on the safe choice, so an accidental Enter does no harm. With `pending` it stays open while the work runs.

::example dialog/alert

## Other frames

::example dialog/kinds

| Frame | For |
|---|---|
| `Dialog` | A short form or a detail |
| `FullScreenDialog` | A long form or a viewer. With `onlyOnPhones` it is an ordinary dialog on wider screens |
| `Drawer` | A panel from the right edge |
| [ModalBottomSheet](/components/bottom-sheet) | Choices within reach of a thumb |

For a hint about one thing, use a [tooltip or a popup](/components/tooltip). For something that is done, use a [snackbar](/components/snackbar).

## The back button

On a phone, people press back to close what is on top. Set `closeOnBack: true`, and the dialog adds a step to the browser history that the back button takes away again. Chrome on Android does this by itself.

## Keyboard

| Key | What it does |
|---|---|
| Tab | Stays inside |
| Escape | Asks to close it |

## Do and do not

do: Say in the title what will happen, and repeat it on the button: "Delete", not "OK".
do: Set `dismissOnClickOutside: false` for a long form, so one wrong click does not lose it.
do: Give a `FullScreenDialog` a button that closes it.
not: Ask before things that can be undone. Do them, and offer "Undo".
not: Open a dialog from a dialog.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-of-component-everywhere).

::looks

## Options

::components
