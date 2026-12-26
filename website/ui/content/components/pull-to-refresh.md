---
title: Pull to refresh
description: Loads a list again when somebody pulls it down, with a button that does the same.
components: PullToRefreshBox
looks: pullToRefreshBox
---
People pull the content down to load it again, when it is at its top.

::example pull-to-refresh/news

Start loading in `onRefresh`, and set `isRefreshing` for as long as it takes.

The gesture cannot be made with a keyboard, and not everybody can make it with a finger. So there is a button too: it shows when the Tab key gets there, or always with `button: "always"`. That is why the component asks for words.

`indicator` draws a sign of your own, and gets the state: at `state.distanceFraction` 1, letting go refreshes. To read it elsewhere too, pass `state: rememberPullToRefreshState()`.

## Keyboard

| Key | What it does |
|---|---|
| Tab | Shows the button |
| Enter, Space | Refresh |

## Do and do not

do: Use it for lists that change by themselves, such as news or messages.
not: Leave the button hidden on a page that is mostly used on a computer. Set `button: "always"` there.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-of-component-everywhere).

::looks

## Options

::components
