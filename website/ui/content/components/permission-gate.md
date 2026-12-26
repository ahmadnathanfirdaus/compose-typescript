---
title: Permission gate
description: Explains why a permission is needed, asks for it, and says what to do after a refusal.
components: PermissionGate
looks: permissionGate
---
A browser asks once. After a refusal, only its settings can change the answer. So `PermissionGate` shows your reason first, and asks when the button is pressed.

::example permission-gate/camera

- `deniedText` says what to do after a refusal.
- `unsupportedText` is for browsers without this feature, and for pages without https.
- `alternative` offers another way, such as choosing a file in place of taking a photo.

The guide about [permissions and devices](framework:/docs/devices) says what a page can ask for.

## Do and do not

do: Say what the picture or the place is used for, and what happens to it.
do: Offer another way where there is one.
not: Ask as soon as a page opens. Most people say no to a question that they do not understand.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-of-component-everywhere).

::looks

## Options

::components
