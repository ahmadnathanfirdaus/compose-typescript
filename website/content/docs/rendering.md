---
title: Rendering and code size
description: A page can be made once, for every request, or in the browser. And how to keep downloads small.
---
## Three ways

Every page can choose with one line. The default is `"export"`.

| `rendering` | The HTML is made | Good for |
|---|---|---|
| `"export"` | once, while building | pages that are the same for everyone |
| `"server"` | for every request | pages that depend on the visitor, or change all the time |
| `"browser"` | on the device | tools and pages behind a sign-in that nobody searches for |

```ts src/pages/dashboard.ts
import { redirect, type PageProps, type ServerLoadContext } from "compose-typescript";
import { Text } from "compose-typescript/ui";
import { dashboardOf } from "../data/dashboard.ts";

export const rendering = "server";

export const load = async ({ cookies, signal }: ServerLoadContext) => {
  const session = cookies.get("session");
  if (!session) return redirect("/sign-in");
  return dashboardOf(session, signal);
};

const DashboardPage = ({ data }: PageProps<typeof load>) => {
  Text(`Good day, ${data.name}`, { as: "h1" });
};
export default DashboardPage;
```

Write the value as a plain text. The plugin reads it from the source, without running the file.

## Pages per request

On a `"server"` page, `load()` also gets the `request`, its `cookies`, and the `response`, whose status and headers you can set.

The answer is not stored by shared caches unless you say so: `export const cacheControl = "public, s-maxage=60"`. A page that sets a cookie is never stored by them.

> The server is one program for all visitors. A variable at the top of a file is shared by everyone, so keep personal data in `load()` and in `remember`.

With `export const streaming = true` the layout and a `Placeholder()` are sent first, and the page follows in the same answer. The status is then always 200, because it has been sent before `load()` is done. The page needs JavaScript to appear.

`vite build` writes two folders. `dist` is public. `dist-server` is the program, and it must not be public.

```bash
PORT=3000 ORIGIN=https://example.com node dist-server/server.mjs
```

This serves both, with Node or Bun. For a host that runs functions, `dist-server/handler.mjs` exports a `handler` that takes a `Request` and gives a `Response`. Serve `dist` as files and send everything else there.

## An app in the browser

`createApp({ rendering: "app" })` writes one empty `index.html` for all addresses, and every page renders on the device. The host has to answer every address with that file. There is no `load()` here, because there is no server to run it; load data in a [ViewModel](/docs/architecture).

Search engines and people without JavaScript see an empty page. Choose this for apps that need a sign-in anyway.

## One file per page

The glob decides how the code is split.

```ts
createApp({ pages: import.meta.glob("./pages/**/*.ts") }); // the code of a page is downloaded when it is opened
createApp({ pages: import.meta.glob("./pages/**/*.ts", { eager: true }) }); // everything at once
```

The first form suits almost every site. The HTML names the files that its page needs, so the browser fetches them together with the start file and not after it.

After a new version is online, an open tab may ask for files that are gone. The framework notices that and loads the page once from the new version.

## Heavy parts

A player or a picker can have a file of its own. The code is downloaded when the part is first shown.

```ts
const VideoPost = lazyComposable(() => import("./video-post.ts"), {
  placeholder: () => Skeleton({ height: 240 }),
});

const Post = (post: { text: string; video?: string }) => {
  Text(post.text, { as: "p" });
  if (post.video) VideoPost({ src: post.video });
};
```

Put `lazyComposable()` at the top level of a file, and write the path as a plain text. On exported pages the part is in the HTML like everything else. Give the placeholder the size of the real thing, so that nothing jumps when people move between pages.

Import a file of your own there, not a whole entry such as `compose-typescript/video`. An entry that is imported this way brings everything that it exports. Every live example on this site is such a part.

## What you pay for

Only what you import is in the download. The small project from [Getting started](/docs/getting-started) has a start file of about 20 KB when compressed. Video, audio, images, dates, files, devices, permissions, and the network have imports of their own.
