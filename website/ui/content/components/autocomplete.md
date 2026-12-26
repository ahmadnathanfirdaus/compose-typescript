---
title: Autocomplete
description: A text field that suggests while somebody types, from a list or from a server.
components: Autocomplete
looks: autocomplete
---
A text field with a list below it. `accepts` decides what may stay in the field.

::example autocomplete/cities

| `accepts` | What may stay in the field |
|---|---|
| `"any"` | Every text. The list only helps |
| `"listed"` | Only what is in the list. Anything else goes back to the last choice |
| `"select"` | Nobody can type. The field only opens the list |

Its value is a text. When the value should be the id of an option, use a [SearchableSelect](/components/select).

`rememberSuggestions()` asks a server. It waits until people stop typing, cancels the request before, and drops answers that come too late. Set `filter: "none"` then, because the server has already filtered.

With `multiple: true` the list stays open, and `onSelect` adds or removes an option. Draw the chosen ones with `chips`.

## Keyboard

| Key | What it does |
|---|---|
| Down, up | Open the list and move in it |
| Enter | Chooses |
| Alt and up | Closes the list |
| Escape | Closes the list |

## Do and do not

do: Say with `emptyText` that nothing was found.
do: Tell people with `resultsText` how many there are. Screen readers read it.
not: Wait for a server without `loading`. People think that there is nothing.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-of-component-everywhere).

::looks

## Options

::components
