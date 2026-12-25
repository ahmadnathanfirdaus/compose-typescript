---
title: Networking
description: A client for JSON with retries and clear errors, and two connections that stay open.
---
These functions come from `compose-typescript/network`.

## Requests

```ts
import { createHttpClient } from "compose-typescript/network";

interface Message { id: number; text: string }

const http = createHttpClient({ baseUrl: "https://api.example.com" });

export const latest = (signal: AbortSignal) => http.get<Message[]>("/messages", { query: { limit: 20 }, signal });
export const send = (text: string, signal: AbortSignal) => http.post<Message>("/messages", { text }, { signal });
```

- An attempt may take 10 seconds. Change it with `timeoutMillis`, for the client or for one request.
- A GET that fails for a passing reason is tried two more times, with a longer pause before each. Other methods are never repeated, because the server may already have done the work.
- Pass `FormData`, a `Blob`, or anything else as the body. Anything else is sent as JSON.

The type in `get<Message[]>` is a promise that you make. The client does not check the answer against it.

## Errors

Every failure is an `HttpError`. Its `kind` says what happened, so you can show the right words.

| `kind` | Meaning |
|---|---|
| `"network"` | the server could not be reached |
| `"timeout"` | it took too long |
| `"status"` | it answered with an error; see `status` and `body` |
| `"parse"` | the answer is not JSON |

A request that you cancel through its signal is not an `HttpError`. It ends with the reason of the signal.

## Signing in

Interceptors sit between the client and the network. `bearerToken()` is one of them. After an answer with status 401 it fetches a new token and repeats the request once. Requests that fail at the same moment share one refresh.

```ts
const session = { token: null as string | null };

const http = createHttpClient({
  baseUrl: "/api",
  interceptors: [bearerToken({
    token: () => session.token,
    refresh: async () => {
      const { token } = await http.post<{ token: string }>("/refresh", {}, { skipInterceptors: true });
      return (session.token = token);
    },
  })],
});
```

`skipInterceptors` matters here. Without it, a refresh that fails with 401 would wait for itself.

## Keeping answers

Nothing is cached unless you ask for it with the request.

```ts
const groups = (signal: AbortSignal) =>
  http.get<string[]>("/groups", { signal, cache: { ttlMillis: 60_000, staleMillis: 600_000, tags: ["groups"] } });

const addGroup = async (name: string) => {
  await http.post("/groups", { name });
  http.cache.invalidate({ tag: "groups" });
};
```

For one minute the answer comes from memory. For ten minutes after that, the old answer is still given at once, while a new one is fetched. Sending a change does not clear anything by itself. Call `http.cache.clear()` when someone signs in or out.

## Files and progress

`onUploadProgress` and `onDownloadProgress` count bytes. `http.download()` gets a file, and `saveBlob()` gives it to the person. For more than one file at a time there is a [queue for uploads](/docs/files#uploads).

## Connections that stay open

`createRealtimeClient()` is a WebSocket, and `createEventStream()` receives events over plain HTTP. Both connect again by themselves, with longer pauses up to 30 seconds.

```ts
type ServerEvent = { type: "message"; text: string } | { type: "typing"; name: string };

const realtime = createRealtimeClient<ServerEvent>({ url: "/ws" });

const Chat = () => {
  const lines = remember(() => mutableStateListOf<string>());
  DisposableEffect(true, () => {
    const stop = realtime.on("message", ({ text }) => { lines.push(text); });
    realtime.connect();
    return () => { stop(); realtime.disconnect(); };
  });
  Text(realtime.isConnected.value ? "Connected" : "Connecting");
  for (const line of lines) Text(line, { as: "p" });
};
```

Every message is a JSON object with a `type`. What you send while offline is dropped, so send important things as a request. After a gap in the connection, ask the server for what you missed.
