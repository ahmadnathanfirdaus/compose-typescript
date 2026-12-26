---
title: Loading, failed, empty
description: Shows the right one of four parts for something that is loaded.
components: UiStateContent
---
A `UiState` is loading, success, or error. `UiStateContent` picks what to show, and it also covers an empty list.

::example ui-state/forecast

- Quick answers never show an indicator. It only appears after 300 ms, and then stays for at least half a second, so it does not flash.
- Until then, what was there before stays.
- After a failed refresh, `UiState.failed()` keeps the old data and notes the error next to it.
- `empty` takes an [EmptyState](/components/empty-state), and `loading` a [skeleton](/components/skeleton).
- Give the words once for the whole app with `LocalLoadingLabels`.

[ViewModels](framework:/docs/architecture) are a good place for a `UiState`. For pages of a list, use an [InfiniteList](/components/infinite-list).

## Do and do not

do: Say what could not be loaded, and offer to try again.
do: Keep old data in view while new data loads.
not: Show the message of the error itself to people. Write one that they understand.

## Options

::components
