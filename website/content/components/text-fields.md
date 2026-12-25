---
title: Text fields
description: Fields with labels, hints, and errors, and formats that change the look of a value but not the value.
components: TextField, TextArea, SecureTextField, FieldIconButton, Form
---
You keep the text, and the field shows it. `onValueChange` gets every change, and what you put into the state is what appears. If you leave a character out, it does not appear.

## The usual ones

`label` is required, because a field without a name cannot be used with a screen reader. Set `hideLabel` when the design has no room for it. An `error` is shown below the field and marks it as invalid.

::example text-fields/basic

## Formats

There are two kinds, and the difference is what ends up in your state.

- A `visualTransformation` only changes the look. The price below is stored as `1500000` and shown as `1.500.000`.
- An `inputTransformation` changes what is typed before you get it. `digitsOnly`, `allCaps()`, `singleSpaces`, and `keepOnly()` are ready to use.

::example text-fields/formats

## Forms

`Form` is a real form, so Enter submits it and the browser can fill it in. Checking the values is up to you.

::example text-fields/form

## Options

::components
