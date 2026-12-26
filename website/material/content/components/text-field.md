---
title: Text field
description: A text that people type, in one line or in several. With a name, a message, units, icons, and buttons.
components: TextField
looks: textField
---
The `label` lies in the field and moves up when somebody is in it or when there is something to read.

::example text-field/variants

## Which variant

| Variant | For |
|---|---|
| `outlined`, the default | Forms. It is clear where the field ends, also with much around it |
| `filled` | Few fields on a quiet page |
| `standard` | A field in a line of text or in a table |

Take one of them for a whole app, with `components: { textField: { variant: "filled" } }` in the [theme](/guide/changing#one-kind-everywhere). `select`, `autocomplete`, and `numberField` have a line of their own there.

## Messages, units, and buttons

`error` is the text of the mistake, and `null` means that all is well. It takes the place of `helperText`.

::example text-field/message

`startAdornment` and `endAdornment` take a text, an icon, or an `IconButton`. Something at the start keeps the label up.

## Several lines

With `multiline` the field grows with its text, from `rows` up to `maxRows`. After that it scrolls. `autoGrow: false` keeps it at `rows`.

::example text-field/note

## In a form

`form.field("email")` brings the value, the function, the error, and the name:

```ts
const EmailForm = () => {
  const form = rememberFormState({
    initial: { email: "" },
    rules: { email: Rules.email("This is not an email address.") },
    onSubmit: ({ email }) => console.info(email),
  });
  Form({ state: form, label: "News" }, () => {
    TextField({ label: "Email", type: "email", autocomplete: "email", ...form.field("email") });
  });
};
```

- `type` and `inputMode` choose the keyboard on a phone. `autocomplete` lets the browser fill the field in.
- `visualTransformation` shows a value in groups, such as a card number, while the value stays plain. See [Text and input](framework:/components/basic-text).
- For a number that goes up and down, there is the [NumberField](/components/number-field).

## Do and do not

do: Keep the `label`. With `hiddenLabel` only screen readers know it, so something else has to say it.
do: Say what is wrong and what is right: "Our tables carry 25 kg".
not: Put the only help into `placeholder`. It is gone with the first letter.
not: Ask for a date, a color, or one of ten words with a text field. Something to choose from has no typing mistakes.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
