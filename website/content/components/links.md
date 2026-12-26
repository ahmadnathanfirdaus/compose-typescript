---
title: Links and titles
description: Links are real ones, so they work before any script runs. A page can change its title when its data arrives.
components: Link, PageTitle
---
## Links

`Link` is an `<a>`. It can be opened in a new tab, and search engines follow it. Within the site it changes the page without loading everything again.

::example links/kinds

- A page of this site starts with a slash: `/docs/state`. The folder of the site and the language are added by themselves.
- A link to the open page gets `aria-current="page"`. Style it with `rememberIsCurrentPath()`.
- The code of a page is fetched early, when the pointer or the focus comes to its link. With data saving on, it is not.
- For a link that looks like a button, take [LinkButton](ui:/components/button) of Compose UI.

## The title of the page

`meta` of a page sets its title. A page that loads its data in the browser does not know everything by then. `PageTitle` sets the title later, for as long as it is shown, and the one from `meta` comes back after that. Screen readers say the title first, and it tells tabs and bookmarks apart.

```ts
import { PageTitle } from "compose-typescript";

const EventTitle = (name: string | null) => {
  PageTitle(name && `${name} | Events`);
};
```

## Options

::components
