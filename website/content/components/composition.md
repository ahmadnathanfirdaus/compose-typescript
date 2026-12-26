---
title: Effects and providers
description: Composables that show nothing. They run code, or change what the ones below them see.
components: LaunchedEffect, DisposableEffect, SideEffect, CompositionLocalProvider, ProvideTextStyle, ComposeUiTheme, PageTitle, ReusableContent, ReusableContentHost, ErrorBoundary
---
The guide about [state and effects](/docs/state) explains when to use which.

## Values for everything below

::example composition/providers

`ComposeUiTheme` changes the theme for a part of the page. Colors that are mixed from others follow the ones you give. One value for a color counts in light and in dark mode.

`ProvideTextStyle({ fontWeight: 700 }, content)` does the same for text: everything inside that brings no style of its own takes it.

## Parts that may fail

`ErrorBoundary` shows something else in place of a part that throws. The rest of the page keeps working. The guide about [errors](/docs/errors) has the details.

::example composition/error-boundary

## The title of the page

`meta` of a page sets its title. A page that loads its data in the browser does not know everything by then. `PageTitle` sets the title later, for as long as it is shown, and the one from `meta` comes back after that. Screen readers say the title first, and it tells tabs and bookmarks apart.

```ts
import { PageTitle } from "compose-typescript";

const EventTitle = (name: string | null) => {
  PageTitle(name && `${name} | Events`);
};
```

## Elements that are used again

`ReusableContent` keeps the elements and forgets what was remembered when its key changes. `ReusableContentHost` takes its content off the page and keeps the elements for later. Both are meant for lists that recycle their rows; most apps need neither.

::example composition/reusable

## Options

`LaunchedEffect` and `DisposableEffect` take one key or more, then the function. TypeScript reports a call without a key.

::components
