---
title: Basic selects and codes
description: A select with a search, one for several choices, a field for a code, and a number with two buttons, all without a look.
components: BasicSearchableSelect, BasicMultiSelect, BasicOtpField, BasicNumberStepper
---
These bring the keyboard, the focus, and what screen readers need. For the ready ones, see [Select](ui:/components/select), [OtpField](ui:/components/otp-field), and [NumberStepper](ui:/components/number-stepper) of Compose UI.

## A select with a search

::example basic-selects/city

It works with the id of an option, so two options can have the same label. The content draws what the closed button shows. `panelModifier`, `searchModifier`, `listModifier`, and `optionModifier` style the rest.

- On phones it opens as a sheet. `opensAs: "popup"` changes that.
- Typing finds every word, in any order and without accents.
- From a server: `rememberRemoteOptions({ load })` gives the options, and asks for more when the end of the list comes near.

`BasicMultiSelect` keeps the list open. Its `fieldBox` gets the chosen options, for chips next to the button.

## A code from a message

::example basic-selects/code

For the browser it is one text field, so pasting works, and phones offer the code from a message. The content draws one place, and is called once for each.

## A number with two buttons

```ts
const Guests = (guests: MutableState<number>) => {
  BasicNumberStepper({
    label: "Guests", value: guests.value, onValueChange: (value) => (guests.value = value), min: 1, max: 12,
    decreaseLabel: "Fewer guests", increaseLabel: "More guests",
  }, ({ direction }) => BasicText(direction === "increase" ? "+" : "-"));
};
```

Holding a button goes on, faster and faster. The number takes typing, the arrow keys, Page Up, Page Down, Home, and End.

## Options

::components
