---
title: Select
description: One of a list, one of a long list with a search, or several of them.
components: Select, SearchableSelect, MultiSelect
looks: select, searchableSelect, multiSelect
---
The closed field is a key, because pressing it opens a list.

| You have | Take |
|---|---|
| Up to about 15 choices that people know | `Select` |
| A longer list, or one from a server | `SearchableSelect` |
| Several choices at once | `MultiSelect` |
| A field that also takes other words | [Autocomplete](/components/autocomplete) |
| Two to six choices with room to show them | [RadioGroup](/components/radio-group) |

## Select

The list is the one of the browser, so phones show their own.

::example select/plain

## With a search

::example select/search

It works with the id of an option, so two options can have the same label. Give those a `description`, so people can tell them apart. Typing finds every word in the label and the description, in any order and without accents.

For objects of your own, pass `optionId: (city) => city.code` and `optionLabel: (city) => city.name`.

## Several

::example select/several

The list stays open while people choose. `showChooseAll` adds a button that chooses everything that fits what was typed. `summary: "count"` shows a number in place of the chips.

## From a server

```ts
const CityField = (city: MutableState<number | null>) => {
  const cities = rememberRemoteOptions({ load: (query, cursor, signal) => api.cities({ query, cursor, signal }) });
  SearchableSelect({
    label: "City", value: city.value, onValueChange: (id) => (city.value = id), ...cities,
    labelFor: (id) => (id === 7 ? "Springfield" : undefined),
  });
};
```

`load` returns `{ items, nextCursor }`, or only the options when there are no more. `labelFor` names a choice whose option is not loaded yet.

## Good to know

- On phones the list opens as a sheet. `opensAs: "popup"` changes that.
- With a `name`, a form sends the id, or one entry for each id.
- `emptyContent: (query) => ...` can offer to add what was typed.
- The words are English until you change them with `LocalSelectLabels` or `labels`.

## Keyboard

| Key | What it does |
|---|---|
| Enter, Space, up, down | Open the list |
| Letters | Open the list and search for them |
| Up, down, Page Up, Page Down | Move in the list |
| Enter | Chooses |
| Escape | Closes the list |
| Backspace | Takes away the choice when `clearable`, or the last one of several |

`Select` has the keys of the browser.

## Do and do not

do: Sort long lists by the alphabet, or by what people use most.
not: Use a list for yes or no.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-of-component-everywhere).

::looks

## Options

::components
