---
title: Getting started
description: Compose UI comes with compose-typescript. Import a component, and its look comes along by itself.
---
> These pages describe version 0.2.0, which is not on npm yet. npm has 0.1.1, where every component is imported from `compose-typescript`. The commands below give you that version until 0.2.0 is out.

Compose UI is a part of the package `compose-typescript`. There is nothing else to install, and nothing to switch on.

```bash
npm create compose-typescript@latest
```

Choose Compose UI when it asks for a design, or say so in advance: `npm create compose-typescript@latest my-app -- --design compose-ui`. In a project that has the framework already, import what you need:

```ts src/pages/index.ts
import { Column, Modifier, mutableStateOf, remember } from "compose-typescript";
import { Button, Text, TextField, Typography } from "compose-typescript/ui";

const HomePage = () => {
  const name = remember(() => mutableStateOf(""));
  Column({ as: "main", modifier: Modifier.padding(24).css({ gap: "16px" }) }, () => {
    Text("Who are you?", { as: "h1", style: Typography.headline });
    TextField({ label: "Name", value: name.value, onValueChange: (text) => (name.value = text) });
    Button({ onClick: () => console.info(name.value) }, () => Text("Save"));
  });
};
export default HomePage;
```

`Column` and `Modifier` belong to the framework: they say where things go. `Button` and `TextField` belong to Compose UI: they have a look. If state, `remember`, or `Modifier` are new to you, begin with [Composables](framework:/docs/composables).

## Where things are

| Import | What |
|---|---|
| `compose-typescript/ui` | Most components, `Colors`, `Typography`, and the theme |
| `compose-typescript/ui/date` | Date and time pickers |
| `compose-typescript/ui/files` | Dropping files, and lists of uploads |
| `compose-typescript/ui/image` | Cropper, viewer, and quality picker |
| `compose-typescript/ui/video`, `/ui/audio` | Players |
| `compose-typescript/ui/qr` | The scanner for QR codes |

An app downloads only the components that it uses. The colors and text styles come along with the first of them.

## Your own colors

```ts src/main.ts
import { createApp } from "compose-typescript";
import { composeUiTheme } from "compose-typescript/ui";

export default createApp({
  pages: import.meta.glob("./pages/**/*.ts"),
  theme: composeUiTheme({ colors: { primary: "teal" } }),
});
```

One accent is enough. [Try a theme](/theme) shows what it does to the components, and gives you the code.

## Where to go next

- [Relief](/guide/relief) explains the look in a few minutes, and helps to choose between components.
- [Change everything](/guide/changing) goes from the whole app to a single icon.
- [All components](/components)
