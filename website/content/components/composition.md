---
title: Effects and providers
description: Composables that show nothing. They run code, or change what the ones below them see.
components: LaunchedEffect, DisposableEffect, SideEffect, CompositionLocalProvider, ProvideTextStyle, Announcement, ReusableContent, ReusableContentHost, ErrorBoundary
moved: ComposeUiTheme
---
The guide about [state and effects](/docs/state) explains when to use which.

## Values for everything below

::example composition/providers

`ProvideTextStyle({ fontWeight: 700 }, content)` does this for text: everything inside that brings no style of its own takes it. For colors and spaces there is the `ThemeScope` of a [theme](/docs/themes#other-values-for-a-part).

## Parts that may fail

`ErrorBoundary` shows something else in place of a part that throws. The rest of the page keeps working. The guide about [errors](/docs/errors) has the details.

::example composition/error-boundary

## Only for screen readers

`Announcement` shows nothing. A screen reader says its text when the text changes, for news that others notice by looking. Keep it outside of any condition: only a change in something that was already there is read.

```ts
import { Announcement } from "compose-typescript";

const ResultCount = (count: number) => {
  Announcement(`${count} results`);
};
```

## Elements that are used again

`ReusableContent` keeps the elements and forgets what was remembered when its key changes. `ReusableContentHost` takes its content off the page and keeps the elements for later. Both are meant for lists that recycle their rows; most apps need neither.

::example composition/reusable

## Options

`LaunchedEffect` and `DisposableEffect` take one key or more, then the function. TypeScript reports a call without a key.

::components

## In Compose UI

This was on this page in version 0.1. It belongs to [Compose UI](ui:/) now.

::moved
