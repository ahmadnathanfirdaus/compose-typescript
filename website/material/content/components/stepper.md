---
title: Stepper
description: Where people are in something with several steps, such as an order, in a row, below each other, or as dots on a phone.
components: Stepper, StepLabel, StepButton, StepIcon, StepContent, MobileStepper
looks: stepper, mobileStepper
---
`steps` is a list, and `activeStep` the place of the open one, from 0. The number of steps means that everything is done.

::example stepper/order

`onStepClick` makes buttons of the steps that are done. With `nonLinear` people can open all of them in any order, and each step says with `completed` whether it is done.

A step can also have `optional`, `description` for a line below its name, `error` for something that has to be corrected, and `enabled: false`.

## Below each other

With content, you draw each step: `StepLabel()`, or `StepButton()` for one that can be pressed, and `StepContent()` for what belongs to it. That opens below the open step.

::example stepper/vertical

`StepLabel` and `StepButton` show the label of their step. They take other words, an `icon`, and something `optional` below:

```ts
Stepper({ contentDescription: "Order", activeStep: 1, steps: [{ label: "Address" }, { label: "Payment" }] }, () => {
  StepLabel(undefined, { icon: () => StepIcon({ text: "?" }) });
});
```

## On a phone

`MobileStepper` has dots between a button back and one that goes on. `variant: "text"` writes "2 / 4", and `"progress"` shows a bar for many steps. It lies at the bottom of the screen. `position: "static"` leaves it where you write it.

::example stepper/phone

## Keyboard

| Key | What it does |
|---|---|
| Tab | Goes to the steps that can be pressed |
| Enter, Space | Open the step |

## Do and do not

do: Keep what was typed when people go back.
do: Use two to six steps, with one or two words each.
not: Mark a mistake only with `error`. Say in `description` what is wrong.
not: Use steps for a form that fits on one page.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
