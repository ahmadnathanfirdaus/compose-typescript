---
title: Switch
description: Turns something on or off at once, like the switch of a lamp. With a name, a message, and in two sizes.
components: Switch
looks: switch
---
A `Switch` is for something that takes effect at once, without a button that saves. For something that is sent with a form, take a [Checkbox](/components/checkbox).

::example switch/settings

`enabled: false` belongs to a setting that depends on another one. Say in `helperText` what is missing.

## Size, color, and place

`labelPlacement` puts the name at the "start", "top", or "bottom" of the switch.

::example switch/looks

`color: "default"` stays gray, also while it is on.

## When a server has to agree

Change the switch first, and take it back when the server says no. People then see at once that something happened:

```ts
const NewsSwitch = (isOn: MutableState<boolean>, save: (on: boolean) => Promise<boolean>) => {
  const scope = rememberCoroutineScope();
  const change = (on: boolean) =>
    scope.launch(async () => {
      isOn.value = on;
      if (!(await save(on))) isOn.value = !on;
    });
  Switch({ label: "News", checked: isOn.value, onCheckedChange: change });
};
```

## Keyboard

| Key | What it does |
|---|---|
| Space | Turns it on or off |

## Do and do not

do: Name the thing, not the action: "Waiting list", not "Switch on the waiting list".
do: Keep the name the same in both states. Screen readers say by themselves whether it is on.
not: Put a switch next to a button that saves. Nobody knows which of the two counts.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
