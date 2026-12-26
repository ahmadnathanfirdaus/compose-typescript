---
title: Card
description: A sheet of paper about one thing, with a picture, words, and what people can do with it.
components: Card, CardHeader, CardMedia, CardContent, CardActions, CardActionArea
looks: card, cardHeader, cardMedia, cardContent, cardActions, cardActionArea
---
A `Card` is about one thing. Its parts go below each other, and you leave out what you do not need.

::example card/thing

| Part | What it is for |
|---|---|
| `CardHeader` | A title with a line below it, an avatar at the start, and a button at the end |
| `CardMedia` | A picture as wide as the card. With `height`, what does not fit is cut off. With content in place of `image`, a video or a map |
| `CardContent` | The words |
| `CardActions` | Buttons in a row |
| `CardActionArea` | Everything that is pressed as a whole |

## A card that can be pressed

`CardActionArea` goes around the picture and the words. With `href` it is one link.

::example card/pressed

Other buttons go into `CardActions`, next to it. A button cannot be inside of another one.

## Line or shadow

`variant: "outlined"` has a line and no shadow. `elevation` says how far a card is above the page, and `raised` puts it at 8. In dark mode, higher cards are lighter.

Say `as` for the meaning: "article" for something that stands by itself, "li" for one of a list.

## Keyboard

| Key | What it does |
|---|---|
| Tab | Goes to the area that can be pressed, and to the buttons |
| Enter, Space | Presses it. An area with `href` takes Enter |

## Do and do not

do: Make the title a heading: `Typography("A radio", { variant: "h5", as: "h2" })`.
do: Say what is in the picture with `contentDescription`, or pass `""` when it is only decoration.
not: Put a card into a card.
not: Use cards for rows that people compare. Take a [Table](/components/table) or a [List](/components/list).

## Colors and parts

These names work in `colors` and `parts` of each component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
