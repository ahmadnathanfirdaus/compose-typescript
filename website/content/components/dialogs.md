---
title: Dialogs and sheets
description: Windows on top of the page, for a question or a task that comes first.
components: AlertDialog, Dialog, FullScreenDialog, Drawer, ModalBottomSheet
---
All of them are built on the `<dialog>` element. The browser keeps the focus inside, makes the page behind it unreachable, and gives the focus back when it closes.

You decide whether it is open. `onDismissRequest` runs for Escape, a click outside, and the back button. Set your state to closed there, or ignore the request to keep it open.

## A question

The title should say what will happen, and the button should repeat it: "Delete", not "OK". The focus starts on the safe choice, so an accidental Enter does no harm. With `pending` the dialog stays open while the work runs.

::example dialogs/alert

## Four frames

::example dialogs/kinds

## The back button

On a phone, people press back to close what is on top. Set `closeOnBack: true`, and the dialog adds a step to the browser history that the back button takes away again. Chrome on Android does this by itself.

## Options

::components
