# ViewModels, layers, server, tests

A few `remember` calls in a page are fine, and a form that is only sent needs `rememberFormState` and no more. Use a ViewModel when a screen loads data in the browser and changes it, and always when the project has other ViewModels.

## Layers

```text
src/
  domain/         models, rules, interfaces of repositories. Imports nothing from the others.
  data/           repositories that talk to a server or to storage. Knows domain.
  presentation/   pages, ViewModels, composables. Knows domain, and never imports data.
  di/             the one place that connects data to presentation
```

## ViewModel

```ts src/presentation/articles/articles-view-model.ts
import { UiState, ViewModel, mutableStateOf } from "compose-typescript";
import type { Article, ArticleRepository } from "../../domain/article.ts";

export class ArticlesViewModel extends ViewModel {
  readonly articles = mutableStateOf<UiState<Article[]>>(UiState.loading);
  readonly query = mutableStateOf("");
  private readonly repository: ArticleRepository;

  constructor(repository: ArticleRepository) {
    super();
    this.repository = repository;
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

- State is `mutableStateOf`, changed only here. No elements, no `document`, no composables.
- Async work goes through `viewModelScope.launch`. Check `signal.aborted` after every `await`.
- Write functions that are passed on as arrow fields, so `this` stays right.
- A change shows at once and goes back when saving fails: set the new value, and in `catch` the last one that was saved. Remember that one apart, because two changes can fail in a row.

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
    empty: () => Text("Nothing here yet."),
  }, (list) => {
    for (const article of list) key(article.id, () => Text(article.title, { as: "h2" }));
  });
};
```

A ViewModel lives as long as its page. In exported pages its `launch()` waits for the browser, so what belongs in the HTML comes from `load()` and is passed in: `new ArticlesViewModel(articles, data)`. `localStorage` exists only in the browser: open it when it is needed, and not at the top of a file.

## A server

```ts src/di/container.ts
import { createHttpClient } from "compose-typescript/network";
import { createArticleApi } from "../data/article-api.ts";
import type { ArticleRepository } from "../domain/article.ts";

const http = createHttpClient({ baseUrl: import.meta.env.VITE_API_URL });

export const articles: ArticleRepository = createArticleApi(http);
```

`http.get<T>(path, { query, signal })` and `http.post<T>(path, body, { signal })` give the JSON, or throw an `HttpError` with `kind` (`"network"`, `"timeout"`, `"status"`, `"parse"`), `status`, and `body`. A GET is tried again by itself. Tokens: `interceptors: [bearerToken({ token, refresh })]`. WebSocket: `createRealtimeClient`.

No server yet? Vite can answer in its place: `plugins: [composeTs(), { name: "api", configureServer: (server) => { server.middlewares.use("/api/orders", (request, response) => { ... }) } }]` in `vite.config.ts`. It is gone in the build.

Lists that come page by page: a `Pager` in the ViewModel, with `InfiniteList({ pager, labels }, (item) => ...)` from the design system. Rows and page numbers: `Pagination`.

## Tests

`vitest.config.ts` needs `plugins: [composeTs({ prerender: false })]` and `environment: "happy-dom"`.

```ts tests/counter.test.ts
import { flushSync, mutableStateOf, remember } from "compose-typescript";
import { Button, Text } from "compose-typescript/ui";
import { renderWithRouter } from "compose-typescript/testing";
import { expect, test } from "vitest";

const Counter = () => {
  const count = remember(() => mutableStateOf(0));
  Button({ onClick: () => count.value++ }, () => Text(`Pressed ${count.value} times`));
};

test("counts", () => {
  const screen = renderWithRouter(() => Counter(), { url: "/" });
  const button = screen.container.querySelector("button")!;
  button.click();
  flushSync();
  expect(button.textContent).toBe("Pressed 1 times");
  screen.dispose();
});
```

- Changes appear a moment later, or at once with `flushSync()`. What closes stays until its animation is over: `await vi.waitFor(() => ...)`.
- Test a ViewModel without a page: give it a repository that answers from memory, and call `vm.clear()` at the end.
- Find things by role and words, and not by class names. There is no layout in happy-dom, so every width is 0.
