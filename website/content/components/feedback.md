---
title: Loading and messages
description: What people see while they wait, when something failed, and when something is done.
components: UiStateContent, LoadingOverlay, NavigationProgress, LinearProgressIndicator, CircularProgressIndicator, Skeleton, SkeletonText, SkeletonAvatar, SkeletonListItem, SkeletonCard, SkeletonTable, SnackbarHost, Announcement
---
## Progress and placeholders

Pass `progress` when you know how far it is. Without it, the indicator shows work of unknown length. Skeletons in the size of the content keep the page still when it arrives.

::example feedback/progress

## One state, four looks

A `UiState` is loading, success, or error. `UiStateContent` picks what to show, and it also covers an empty list. Quick answers never show an indicator: it only appears after 300 ms, and then stays for at least half a second, so it does not flash.

::example feedback/ui-state

After a failed refresh, `UiState.failed()` keeps the old data and notes the error next to it. [ViewModels](/docs/architecture) are a good place for that.

## Messages and blocking

`SnackbarHost` shows one short message at a time, with an action such as "Undo". Keep its state in a ViewModel or in `remember`. `LoadingOverlay` blocks what is below it right away and shows its spinner a moment later.

::example feedback/snackbar

`NavigationProgress` is the line at the top while the next page loads. Put it into the layout of the app once, as this site does.

## Only for screen readers

`Announcement` shows nothing. A screen reader says its text when the text changes, for news that others notice by looking. Keep it outside of any condition: only a change in something that was already there is read. The components on this page do this themselves.

```ts
import { Announcement } from "compose-typescript";

const ResultCount = (count: number) => {
  Announcement(`${count} results`);
};
```

## Options

::components
