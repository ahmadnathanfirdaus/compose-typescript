---
title: Text field
description: One line, several lines, or a password, with a label, a hint, and an error.
components: TextField, TextArea, SecureTextField, FieldIconButton
looks: textField, textArea, secureTextField, fieldIconButton
---
A field takes something in, so it is sunken. `TextField` has one line, `TextArea` several, and `SecureTextField` hides what is typed.

::example text-field/basic

You keep the text. `onValueChange` gets every change, and the field shows what you put into the state.

- For one of many known things, use a [select](/components/select) or an [autocomplete](/components/autocomplete).
- For a date, use a [date picker](/components/date-picker). For a number that changes by a few steps, use a [number stepper](/components/number-stepper).
- For a code from a message, use a [code field](/components/otp-field).

## States

::example text-field/states

While `error` is set, the line and the message have the color for errors, and the field counts as wrong for screen readers. That wins over a border color of your own.

The message grows into its place, and so it does below every other field and choice. `animationSpec: null` makes it appear at once.

## Formats

- A `visualTransformation` only changes the look. The price below is stored as `1500000`.
- An `inputTransformation` changes what is typed before you get it. `digitsOnly`, `allCaps()`, `singleSpaces`, and `keepOnly()` are ready to use.

::example text-field/formats

## In a form

`rememberFormState()` keeps the values, says what is wrong, and sends them. The guide about [forms](framework:/docs/forms) has the rest.

::example text-field/form

## Keyboard

| Key | What it does |
|---|---|
| Enter | Sends the form around a `TextField`, or calls `onSubmit` |
| Tab | Goes to a button in the field, such as "Show password" |

## Do and do not

do: Write what belongs in the field into `supportingText`, where it stays while people type.
do: Set `autocomplete`, so the browser can fill it in.
do: Say in an error how to repair it.
not: Use the `placeholder` as the label. It is gone after the first letter.
not: Hide the label, unless what is around the field names it.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-of-component-everywhere).

::looks

## Options

::components
