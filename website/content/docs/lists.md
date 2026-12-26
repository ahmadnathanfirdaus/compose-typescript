---
title: Lists and tables
description: From five rows to ten thousand. Which component to take, and what each one costs.
---
## Which one

| You have | Take |
|---|---|
| Up to about a hundred items | a loop with `key()` in a `Column` or `Grid` |
| Many items that are all there already | `LazyColumn`, `LazyRow`, or a lazy grid |
| Items that come page by page from a server | a `Pager` with `InfiniteList`, or `Pagination` |
| Rows to read, and to sort by a column | `Table` |
| Rows to search, filter, select, or arrange | `DataTable` |

Start with the loop. Everything is in the HTML, the search of the browser finds it, and links to an item work. A lazy list gives some of that up to stay fast.

## A loop

```ts
const People = (people: { id: number; name: string }[]) => {
  Column(() => {
    for (const person of people) key(person.id, () => Text(person.name));
  });
};
```

Without `key()` the rows are told apart by position. After sorting, the open menu of the third row would then belong to someone else.

## Lazy lists

A lazy list keeps only the rows near the screen on the page, and leaves empty room for the others.

```ts
const Messages = (messages: { id: number; text: string }[]) => {
  LazyColumn({ label: "Messages" }, ({ items, stickyHeader }) => {
    stickyHeader(() => Text("Today"));
    items(messages, { key: (m) => m.id }, (m) => Text(m.text, { as: "p" }));
  });
};
```

What to know before you choose it:

- By default it scrolls with the page. `scroll: "self"` makes it a box with its own scrolling, which needs a height.
- Exported HTML holds the first 20 items. `initialItemCount` changes that. Shorter lists are always complete.
- Rows may differ in height, also while they are on the page. What the reader looks at stays in place.
- A row that is far away loses what it remembered with `remember`. Use `rememberSaveable` for what should come back.
- The browser finds text with Ctrl+F only in rows that are on the page. Up to about a thousand rows, `keepAllItems` keeps all of them.
- Browsers limit the height of a page. About 400,000 rows of 40 px is the most.

`rememberLazyListState()` gives the position and moves the list. The position comes back with the back button and after a reload.

For a chat, `reverseLayout: true` starts at the bottom and stays there while messages arrive, unless the reader scrolled up.

### Rows that come and go

`animateItem()` on the outermost element of an item fades new rows in and moves the others to their place. Scrolling never starts an animation.

## Page by page

A `Pager` loads and remembers; it belongs in a ViewModel. A source gets the cursor of the next page, or nothing for the first one.

```ts
interface Post { id: number; text: string }

class FeedViewModel extends ViewModel {
  readonly posts: Pager<Post>;

  constructor(repository: { feed: (cursor: string | null, signal: AbortSignal) => Promise<{ items: Post[]; nextCursor: string | null }> }) {
    super();
    this.posts = new Pager({
      scope: this.viewModelScope,
      source: (cursor, signal) => repository.feed(cursor, signal),
      itemKey: (post) => post.id,
    });
  }
}

const Feed = (vm: FeedViewModel) => {
  InfiniteList({
    pager: vm.posts,
    labels: { loading: "Loading", failed: "Loading failed.", retry: "Try again", loadMore: "More posts" },
  }, (post) => Text(post.text, { as: "p" }));
};
```

If your server counts pages instead, wrap the source in `numberedPages()`. On a screen without a ViewModel, `rememberPager()` does the same.

A list that never ends hides the footer. For results that people compare or come back to, `Pagination` with `rememberPagination()` is better: every page has an address.

## Tables

Both are real tables for a screen reader. Live examples are on the pages about [Table](ui:/components/table) and [DataTable](ui:/components/data-table).

`Table` shows what you give it, and sorts it when a column has `sortBy`. `DataTable` does the work on rows that are in the browser. When there are too many to download, pass `pagination` for a server and ask it in `onQueryChange`; the table then shows the rows as they come.
