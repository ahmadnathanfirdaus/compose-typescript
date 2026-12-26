---
title: Installable apps
description: Put a site on the home screen, open it without a connection, and send it messages.
---
## Switch it on

```ts vite.config.ts
import composeTs from "compose-typescript/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [composeTs({
    pwa: {
      name: "Harbor times",
      icons: ["/icon-192.png", "/icon-512.png", { src: "/icon-maskable.png", purpose: "maskable" }],
      offline: "/offline",
      rules: { "/media/**": "cache-first" },
      queue: { paths: ["/api/messages/**"] },
    },
  })],
});
```

The build writes `manifest.webmanifest` and `sw.js`, the service worker. It also checks the options: an icon that does not exist, or that is smaller than it says, stops the build.

Let your host send `sw.js` and all HTML with `Cache-Control: no-cache`. Otherwise people stay on an old version.

## What is stored

Without any rule, only the files of the app and the exported pages that someone visited are kept. Nothing from an API is stored unless a rule says so.

- `offline` is a page that is shown when there is no connection and the page was never visited.
- `rules` stores other addresses. `*` stands for one part of the path, and `**` for everything below. The first match counts.
- `queue` keeps changes that found no connection, and sends them later in the same order. The page gets status 202 in the meantime.

`rememberQueuedRequests().count` is how many changes wait, for a line such as "2 messages will be sent once you are online".

> A stored answer is a file on the device. Call `clearStoredData()` from `compose-typescript/pwa` when someone signs out, or the next person may find it.

## A new version

The new version is downloaded in the background and waits. Starting it loads the page anew, so ask first.

```ts
const UpdateNotice = () => {
  const update = rememberAppUpdate();
  if (!update.isReady) return;
  Text("A new version is ready.");
  Button({ onClick: update.apply, loading: update.isApplying }, () => Text("Update"));
};
```

## Installing

Chrome and Edge let a page offer the installation. Safari does not, so people need an explanation there. `rememberInstallPrompt()` covers both.

```ts
const InstallButton = () => {
  const prompt = rememberInstallPrompt();
  if (prompt.canInstall) Button({ onClick: () => void prompt.install() }, () => Text("Install"));
  else if (prompt.guide === "ios") Text("Tap the share button, then Add to Home Screen.");
};
```

## Push messages

`rememberPushSubscription()` asks for the permission and hands you a subscription to send to your server. A message in the form `{ title, body, iconUrl, href, tag }` is shown as it is. For another form, write a worker file of your own, set it as `worker`, and call `installWorker({ push: { toNotification } })` in it.

On an iPhone, push messages only work after the site was added to the home screen. The state says so: its `unsupportedReason` then has the kind `"needs-install"`.

`rememberAppBadge(count)` keeps a number on the icon of the installed app, such as unread messages. It stays there when the app is closed. An iPhone shows it once notifications are allowed.

## Taking it back

A service worker stays on the devices of your visitors after you remove the option. To get rid of it, build with `remove: true` in the `pwa` options, and leave it like that for as long as people may come back.

While you develop, there is no worker unless you set `dev: true`.
