---
title: Images and icons
description: Pictures that do not move the page while they load, line icons, and other pages in a frame.
components: Image, Icon, Video, Embed
moved: Carousel
---
## Images

`contentDescription` is required. Pass an empty text for a picture that only decorates. Give `width` and `height` as well: the browser then keeps the room free, and nothing jumps when the picture arrives.

::example media/image

Images load when they come near the screen. For the main picture of the first screen, set `priority: true`, so it starts at once. `sources` adds other formats or crops, and `srcSet` other sizes.

## Icons

The framework has no set of icons. `Icon` draws the paths you give it as lines, in the color of the text around it.

::example media/icons

## Video and other pages

`Video` is the plain `<video>` of the browser. For your own controls, captions, and speeds there is a [player](ui:/components/video-player) in Compose UI. `Embed` shows another page in an iframe and asks for a title, which screen readers need.

## Options

::components

## In Compose UI

These were on this page in version 0.1. They have a look, so they belong to [Compose UI](ui:/) now.

::moved
