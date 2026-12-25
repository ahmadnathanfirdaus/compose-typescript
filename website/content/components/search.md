---
title: Search and suggestions
description: Fields that suggest while someone types, and a search bar that takes the whole screen on phones.
components: Autocomplete, SearchBar, SearchSuggestionList, SearchSuggestion, HighlightedText
---
## Autocomplete

It is a text field with a list below it. The arrow keys walk through the list, Enter chooses, and Escape closes it. `accepts` decides what may stay in the field: any text, only what is listed, or nothing that is typed at all.

::example search/autocomplete

`rememberSuggestions()` waits until the person stops typing, cancels the request before, and drops answers that come too late. Set `filter` to `"none"` then, because the server has already filtered.

With `multiple: true` the list stays open and `onSelect` adds or removes an option. Draw the chosen ones with `chips`.

## Search bar

The search of this site is a `SearchBar`. From the width in `inlineFrom` on, the suggestions float below the field. On narrower screens it covers everything, so the results are not squeezed in above the keyboard.

::example search/search-bar

## Options

::components
