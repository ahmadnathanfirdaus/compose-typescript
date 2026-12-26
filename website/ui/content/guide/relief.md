---
title: Relief, the look
description: Height tells what a thing does. Four heights, one accent, and the rules that follow from them.
---
One idea carries the look: height tells what a thing does. People see at once what can be pressed.

## Four heights

| Height | What | How it is drawn |
|---|---|---|
| **Key**, stands out | Whatever does something when pressed: buttons, the thumb of a switch, the open tab | A solid side below, without blur. It goes down when it is pressed |
| **Plate**, lies flat | What holds other things: cards, bars, lists, tables | A surface color. No side, no shadow |
| **Well**, sunken | Whatever takes something in: fields, checkboxes, the groove of a slider, the tray of tabs | A shadow inside, at the top |
| **Floating** | What lies above the page for a while: menus, dialogs, messages | A side and a soft shadow |

## What follows from it

- **A side is a promise.** Nothing that cannot be pressed has one: no badge, no plain card, no heading. Links in a text have an underline and no side.
- Pressing moves nothing else. The layout stays the same while a key goes up or down.
- What is switched off lies flat and is paler. It does not only get paler.
- What is chosen in a tray is a raised key inside of a well. So it can be seen without color too.
- What is on stays down, and takes the tint of the accent.
- Quiet things, such as rows of a list or a text button, have no height. They answer with a color when the pointer is over them.

## One accent

The accent is for the main action, for what is on, and for what is chosen. It is not for headings and not for decoration. If you see it in more than a few places on a page, some of them can go.

Error, success, and warning have colors of their own. Say it in words too: a color alone says nothing to many people.

## Corners

Small parts have 6 px, keys and fields 9, plates 14. Something inside of something has the smaller corner. Full circles are for radio buttons, avatars, and spinners.

## Motion

Short and mechanical. A key goes down in 60 ms and up in 140. For people who asked for less motion, nothing moves, and colors change at once.

## Compact

Everything that is pressed is 44 px high. In tools with much on the screen, `density: "compact"` makes that 34. On touch screens it still reacts within 44 px.

```ts
const Tools = (content: Content) => ComposeUiTheme({ density: "compact" }, content);
```

[Tokens](/tokens) has all values.
