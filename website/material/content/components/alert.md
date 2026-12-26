---
title: Alert
description: A short message on the page about something that went well, went wrong, or is good to know.
components: Alert, AlertTitle
looks: alert, alertTitle
---
An `Alert` is a message that stays where it is on the page. `severity` says what kind it is, and decides the icon and the color.

::example alert/severities

| `variant` | For |
|---|---|
| "standard", the default | Most messages |
| "outlined" | One on a colored background, or next to other things with a line |
| "filled" | The one that nobody may miss |

For a message about something that was just done, which goes by itself, take a [Snackbar](/components/snackbar). For a question, take a [Dialog](/components/dialog).

## One that can be closed

`onClose` adds a button, and `closeText` is its name. The alert does not go by itself: take it away in `onClose`. A `Collapse` around it lets the page close the gap slowly.

::example alert/closing

`AlertTitle` is the first line of a message that has more to say. `action` puts something else at the end, such as a small `Button`, and then there is no close button.

## What screen readers do

| `role` | They |
|---|---|
| "alert", the default | Interrupt what they read, as soon as it appears |
| "status" | Finish what they read first |
| "none" | Read it like any other text. For a message that is there from the start |

## Do and do not

do: Say what people can do about it, and not only that something is wrong.
do: Name the kind of message in its words. Not everybody sees the color.
not: Use "alert" for good news. Take `role: "status"`.
not: Show a mistake in a form only here. Say it at the field too.

## Colors and parts

These names work in `colors` and `parts` of each component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
