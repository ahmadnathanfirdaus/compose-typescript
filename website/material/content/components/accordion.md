---
title: Accordion
description: Names below each other that open to show more, for questions, settings, and details.
components: Accordion, AccordionGroup, AccordionSummary, AccordionDetails, AccordionActions
looks: accordion, accordionSummary, accordionDetails, accordionActions
---
An `Accordion` has a `summary` that is always there, and content that opens below it.

::example accordion/questions

It is a `<details>`, so it opens before any script runs, and searching on the page finds what is in it.

## One or several

In an `AccordionGroup`, opening one closes the others. `allowMultiple` lets several be open. Without a group, each one is on its own, and those with the same `group` open one at a time.

Several of them below each other look like one sheet. An open one moves away from the others, unless you set `disableGutters`.

## Open and closed

Leave out `expanded`, and it keeps that itself. `initiallyExpanded` opens it at first. With `expanded` and `onExpandedChange` it is in your state.

::example accordion/actions

`enabled: false` keeps it as it is. `AccordionActions` holds the buttons at the end.

## The summary

`summary` takes a text, or an `AccordionSummary` with an `expandIcon`. For a heading that people can jump to with a screen reader, put `Typography(question, { as: "h2" })` into it.

A theme can give the arrow to all of them:

```ts
materialTheme({ components: { accordionSummary: { expandIcon: () => SvgIcon(ARROW) } } });
```

## Keyboard

| Key | What it does |
|---|---|
| Enter, Space | Opens and closes it |
| Up, Down | Goes to another one in an `AccordionGroup` |
| Home, End | Goes to the first or the last one in the group |

## Do and do not

do: Let the summary say what is inside, so people know whether to open it.
do: Open the one that most people need, with `initiallyExpanded`.
not: Hide something that everybody has to read.
not: Put a button into the summary. The whole line opens the accordion.

## Colors and parts

These names work in `colors` and `parts` of each component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
