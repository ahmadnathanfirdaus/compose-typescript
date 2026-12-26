---
title: Form parts
description: A name, a message, and a group for controls in a form. Most components bring them along, and these are for the rest.
components: FormGroup, FormControlLabel, FormLabel, FormHelperText
looks: formGroup, formControlLabel, formLabel, formHelperText
---
Every field and every control here has a `label`, an `error`, and a `helperText` of its own. So a form needs little more than `rememberFormState()` of the framework, which keeps the values and knows the rules:

::example form-parts/register

Press "Register" without filling anything in: every field says what is missing, and the focus goes to the first one. [Forms](framework:/docs/forms) has the rules, lists, several steps, and checks on a server.

## A group

`FormGroup` puts one name above several checkboxes or switches, and one message below them. In the form above, the rule of the first box speaks for both, so its `error` goes to the group.

`enabled: false` switches off everything inside. For radio buttons there is the [RadioGroup](/components/radio-group), which looks the same.

## A control of your own

| Part | What it is for |
|---|---|
| `FormLabel` | The name above a control |
| `FormHelperText` | Help or an error below it. It makes room for itself when there is something to say |
| `FormControlLabel` | A name next to a control, also with a link in it |

`rememberField()` connects them: give `field` to the name and the message, and `field.controlModifier` to the control. Then a press on the name goes to the control, and screen readers read the message with it.

::example form-parts/own

`FormHelperText` shows an error in red with `invalid: field.isInvalid`.

## Do and do not

do: Use the `label` of a component when it has one. It does the same with less code.
do: Say how to go on: "Choose an hour", not "Invalid input".
not: Switch off the button that sends until all is right. Nobody finds out what is missing.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
