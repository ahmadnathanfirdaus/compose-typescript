---
title: Logging
description: Lines for finding mistakes, with levels and tags as on Android, in the console and on your server.
---
These functions come from `compose-typescript/log`.

```ts
import { Log } from "compose-typescript/log";

Log.d("Cart", "added", item);
Log.w("Cart", () => `slow: ${JSON.stringify(cart)}`);
Log.e("Cart", "could not pay", error);
```

The first text is a tag, the second the message. Anything after that is a detail. An error keeps its stack. A message can be a function, which is only called when somebody listens.

| Level | For | In builds |
|---|---|---|
| `v`, `d` | whoever writes the app | left out, with their arguments |
| `i` | what happened | on the server; in the browser when asked for |
| `w`, `e` | what went wrong | yes |

Do not do work in the arguments of `Log.d` that the app needs: in a build it does not happen. Import `Log` directly from `compose-typescript/log`. Through a file of your own, the lines stay in the build. To keep them on purpose, for example for testers, use `composeTs({ debugLogs: true })`.

In Chrome, `v` only shows when "Verbose" is turned on in the console.

## Levels

```ts
configureLog({ level: "i", tags: { Cart: "d" } });
Log.setLevel("w", "Cart"); // later
Log.setLevel(null, "Cart"); // like all others again
```

`"none"` is silent. `Log.isLoggable("i", "Cart")` tells whether anybody listens.

On a live site, type this into the console of the browser. It works within a second, and only on that device:

```ts
localStorage["compose-typescript:log"] = "*:i Cart:none"
delete localStorage["compose-typescript:log"]
```

## Targets

```ts
configureLog({
  targets: [consoleLogTarget({ json: true }), serverLogTarget({ url: "/api/log" })],
});
```

- `consoleLogTarget()` is the default. On the server it writes one line per message, or JSON with `json: true`.
- `serverLogTarget({ url })` collects lines from `i` up and sends them every 5 seconds, and when the page is left. Without a connection it keeps the last 500 in memory until the page is closed.
- `memoryLogTarget()` keeps the last 200 in `entries`, for tests.
- Your own is an object with `write(entry)`. Use `toPlain()` on the details before you send them anywhere.

Your server gets a POST with JSON:

```json
{ "page": "k3f9x2", "dropped": 0, "entries": [
  { "n": 1, "time": 1798243200000, "level": "warn", "tag": "Cart", "message": "slow", "details": [], "path": "/cart" }
] }
```

`page` is new for every page load. Together with `n` it shows lines that arrived twice. `dropped` counts lines that were lost. Answer with any 2xx status. After 408, 429, 5xx, or no answer, the lines are sent again later. After any other status they are dropped. Anybody can send to this address, so limit it, and do not trust what is in it.

In a service worker, call `event.waitUntil(flushLog())` before the event ends.

## Secrets

The server target, and the console on the server, hide the values of fields with names such as `password`, `token`, `cookie`, `apiKey`, and `pin`, also deep inside objects and in addresses. Add your own names:

```ts
configureLog({ redact: ["nik", "motherName"] });
```

This goes by name. A secret in a plain sentence, or in the path of a page, is not noticed. The console of the browser shows objects as they are.

## Errors

```ts
logErrors();
```

Every error in a composable, effect, event handler, or `load()` goes to `Log.e`, and with it to your server. In the dev server the line also names the composables around it.
