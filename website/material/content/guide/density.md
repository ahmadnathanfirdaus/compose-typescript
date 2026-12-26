---
title: Density
description: Lower buttons, fields, and rows for screens with much on them, without making anything too small for a finger.
---
Tables, admin pages, and tools often need more on one screen. With `density: "compact"` everything that people press or fill in gets lower:

```ts
materialTheme({ density: "compact" });
```

## What gets lower

The text keeps its size. Buttons get 4 px lower, rows of lists 8 px, and fields and rows of tables 12 px.

::example density/both

## A part of a page

A table can be compact while the rest of the page is not:

```ts
MaterialTheme({ density: "compact" }, () => Orders());
```

## On touch screens

Nothing changes there. What is easy to hit with a mouse is too small for a finger, so the browser is asked what people point with. You do not need two versions.

## Density and size

`size: "small"` is something else. It is for one component that matters less than the others, it also makes the text smaller, and it counts on phones too. Both work together.

| Use | When |
|---|---|
| `density: "compact"` | The whole app, or a whole table, is for people at a desk |
| `size: "small"` | One button next to others, a chip in a row of a list |
| `dense` of a `List` | One list |
