---
title: Effects and providers
description: Composables that show nothing. They run code, or change what the ones below them see.
components: LaunchedEffect, DisposableEffect, SideEffect, CompositionLocalProvider, ProvideTextStyle, MaterialTheme, PageTitle, ReusableContent, ReusableContentHost, ErrorBoundary
---
The guide about [state and effects](/docs/state) explains when to use which.

## Values for everything below

::example composition/providers

`MaterialTheme` changes the theme for a part of the page. Colors that are mixed from others follow the ones you give. A color that you give for one mode only is used in both.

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
