---
title: Speed dial
description: A floating button that opens three to six actions next to it, for the mouse, for touch, and for the keyboard.
components: SpeedDial, SpeedDialAction, SpeedDialIcon
looks: speedDial, speedDialAction
---
A floating button for several things that people often start. Its place comes from the `modifier`, or from the `floatingActionButton` of a [Scaffold](/components/scaffold).

::example speed-dial/new

The mouse only has to be over the button. `opensOnHover: false` asks for a press. Choosing an action closes it, and so does a press next to it.

## Names

An icon alone says little. Without `showLabel`, its name is only in a tooltip, and people on phones do not find that. `labelPlacement` says on which side the name is.

## Direction and icon

`direction` is "up", "down", "start", or "end". `SpeedDialIcon` turns while the dial is open, which makes a cross out of the plus. It takes another `icon`, and an `openIcon` for the open one:

```ts
const Dial = (isOpen: boolean, setOpen: (open: boolean) => void) => {
  SpeedDial({
    open: isOpen, onOpenChange: setOpen, contentDescription: "Edit", direction: "end",
    icon: () => SpeedDialIcon({ icon: () => SvgIcon(PEN), openIcon: () => SvgIcon(CROSS) }),
  }, () => SpeedDialAction({ label: "Rename", icon: () => SvgIcon(PEN), onClick: () => {} }));
};
```

`hidden` takes the button away, such as while people scroll down.

## Keyboard

| Key | What it does |
|---|---|
| Enter, Space | Open it and go to the first action, or choose one |
| The arrow key that points to the actions | Opens it, and goes on to the next one |
| The other arrow key | Goes back, and at last to the button |
| Home, End | Go to the first and the last action |
| Escape | Closes it, and the focus goes back to the button |

## Do and do not

do: Use `showLabel` where people use phones.
do: Give it three to six actions of the same kind, such as things to add.
not: Use it for one action. That is a floating button that does it at once.
not: Put two of them on a page.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
