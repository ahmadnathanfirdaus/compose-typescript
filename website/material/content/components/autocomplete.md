---
title: Autocomplete
description: A text field with a list to search in. For one choice, several, or any text, also with options from a server.
components: Autocomplete
looks: autocomplete
---
What people type looks for every word in the names and the descriptions. The value is the `id` of the choice, and `null` while there is none.

::example autocomplete/things

An option is a text, or an object with an `id` and a `label`. A `description`, an `icon`, a `group`, and `enabled` can come along.

## Four kinds

| Options | The value |
|---|---|
| None | The id of one option, or `null` |
| `multiple` | A list of ids, shown as chips |
| `freeSolo` | Any text. The options only help |
| `multiple` and `freeSolo` | A list of texts. Enter adds the one that was typed |

Without `freeSolo`, a text that is no option goes away when people leave the field.

::example autocomplete/several

For objects of your own, `optionId` and `optionLabel` say how to read them. `limitTags` shows a number in place of more chips while nobody is in the field.

## From a server

`rememberRemoteOptions()` waits until people stop typing, asks, and drops an answer that comes too late. Spread it into the component:

```ts
const CityField = (city: MutableState<number | null>) => {
  const cities = rememberRemoteOptions({ load: (query, cursor, signal) => api.cities({ query, cursor, signal }) });
  Autocomplete({
    label: "City", value: city.value, onValueChange: (id) => (city.value = id), ...cities,
    labelFor: (id) => (id === 7 ? "Springfield" : undefined),
  });
};
```

`labelFor` names a choice whose option is not loaded yet.

## Words

"Clear", "Open", and "No options" are English. `labels` changes them for one field, and `LocalSelectLabels` for a whole app.

## Keyboard

| Key | What it does |
|---|---|
| Up, down | Open the list and move in it |
| Enter | Chooses, or adds the text with `freeSolo` and `multiple` |
| Escape | Closes the list |
| Backspace | Takes away the last chip, when no text is in the field |

## Do and do not

do: Say in `labels.empty` what people can do when nothing is found.
do: Use `description` to tell two options with the same name apart.
not: Use it for five choices. A [Select](/components/select) shows all of them at once.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
