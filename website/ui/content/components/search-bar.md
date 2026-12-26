---
title: Search bar
description: A search with suggestions that floats below the field, or takes the whole screen on phones.
components: SearchBar, SearchSuggestionList, SearchSuggestion, HighlightedText
looks: searchBar, searchSuggestion, highlightedText
---
The search at the top of this page is a `SearchBar`. From the width in `inlineFrom` on, the results float below the field. On narrower screens they cover everything, so they are not squeezed in above the keyboard.

::example search-bar/dishes

For one value in a form, use an [autocomplete](/components/autocomplete).

- `collapsedToIcon: true` leaves only a button on phones.
- `closeOnBack: true` lets the back button of a phone close it.
- `HighlightedText` marks the letters that fit what was typed.

## Keyboard

| Key | What it does |
|---|---|
| Down, up | Move in the suggestions |
| Enter | Opens the suggestion, or searches for the text |
| Escape | Closes the suggestions, and then clears the text |

## Do and do not

do: Show something before people type, such as their last searches.
do: Say what to do when nothing was found.
not: Search with every letter on a server. `rememberSuggestions()` waits for a pause.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-of-component-everywhere).

::looks

## Options

::components
