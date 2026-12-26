---
title: ViewModels and layers
description: Where to put the logic of a screen, and a way to divide an app that has grown out of one folder.
---
None of this is required. A page with a few `remember` calls is fine. When a screen loads, saves, and handles errors, a ViewModel keeps that out of the composables.

## ViewModel

A ViewModel holds the state of a screen and the functions that change it. It knows nothing about elements, so it can be tested without a page.

```ts src/presentation/articles/articles-view-model.ts
import { UiState, ViewModel, mutableStateOf } from "compose-typescript";
import type { Article, ArticleRepository } from "../../domain/article.ts";

export class ArticlesViewModel extends ViewModel {
  readonly articles = mutableStateOf<UiState<Article[]>>(UiState.loading);

  constructor(private readonly repository: ArticleRepository) {
    super();
    this.refresh();
  }

  refresh = () => {
    this.articles.value = UiState.refreshing(this.articles.value);
    this.viewModelScope.launch(async (signal) => {
      try {
        const articles = await this.repository.latest(signal);
        if (!signal.aborted) this.articles.value = UiState.success(articles);
      } catch (error) {
        if (!signal.aborted) this.articles.value = UiState.failed(this.articles.value, error, this.refresh);
      }
    });
  };
}
```

- `viewModelScope` cancels its work when the screen closes. Check `signal.aborted` after every `await`, because a cancelled function still runs to its end.
- `UiState.refreshing()` and `UiState.failed()` keep the data that is already there. People go on reading while the new version loads or fails.
- During the HTML export, `launch()` waits. What the page needs from the start should come from [load()](/docs/pages#data-at-build-time).

`rememberViewModel()` keeps it for as long as the page is shown.

```ts src/presentation/articles/articles-screen.ts
import { key, rememberViewModel } from "compose-typescript";
import { Text, UiStateContent } from "compose-typescript/ui";
import { articles } from "../../di/container.ts";
import { ArticlesViewModel } from "./articles-view-model.ts";

export const ArticlesScreen = () => {
  const vm = rememberViewModel(() => new ArticlesViewModel(articles));
  UiStateContent({
    state: vm.articles.value,
    labels: { loading: "Loading articles", failed: "The articles could not be loaded.", retry: "Try again" },
  }, (list) => {
    for (const article of list) key(article.id, () => Text(article.title, { as: "h2" }));
  });
};
```

## Three layers

The apps that were made with compose-typescript so far are divided like this:

```text
src/
  domain/         models, rules, and what a repository can do. Imports nothing from outside.
  data/           repositories that talk to a server or to storage. Knows domain.
  presentation/   pages, ViewModels, composables. Knows domain, but not data.
  di/             the one place that puts data into presentation
  resources/      texts per language
```

The point is the direction. The rules of the app do not depend on the server, and the pages do not know where data comes from. For a test, you pass another repository.

`di/container.ts` can be as simple as this. No library is needed.

```ts src/di/container.ts
import { createHttpClient } from "compose-typescript/network";
import { createArticleApi } from "../data/article-api.ts";
import type { ArticleRepository } from "../domain/article.ts";

const http = createHttpClient({ baseUrl: import.meta.env.VITE_API_URL });

export const articles: ArticleRepository = createArticleApi(http);
```

A test can guard the direction by reading the imports of every file.

## Longer than a page

`rememberViewModel()` ends with the page. For something that should still be there when people come back, such as a long feed, use `retain`. For something that belongs to the whole app, such as who is signed in, make one object and pass it down with a [CompositionLocal](/docs/state#compositionlocal).
