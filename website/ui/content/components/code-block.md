---
title: Code and keys
description: Lines of code with a button that copies them, and the keys to press for a shortcut.
components: CodeBlock, Kbd
looks: codeBlock, kbd
---
::example code-block/code

A `CodeBlock` shows code with a button that copies it. Long lines scroll sideways, or go on below with `wrap: true`. `maxHeight` makes long code scroll.

Compose UI has no highlighter. `highlight` draws the code with colors, as elements with the same text. Do the work in `load()` where you can, so nobody downloads a highlighter. This site does it that way.

`Kbd` shows keys. It lies flat, because it is a picture of a key and nothing happens when it is pressed. For signs such as ⌘, give screen readers words with `contentDescription`.

`copyLabel` and `copiedLabel` are English until you change them.

## Keyboard

| Key | What it does |
|---|---|
| Tab | Goes to the button that copies, and to the code |
| Arrow keys | Scroll the code |

## Do and do not

do: Name the file or the program in `title`.
not: Put the sign of a terminal, such as `$`, into the code. People copy it too.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-of-component-everywhere).

::looks

## Options

::components
