---
title: Images and icons
description: Pictures that do not move the page while they load, line icons, and rows to swipe through.
components: Image, Icon, Carousel, Video, Embed
---
## Images

`contentDescription` is required. Pass an empty text for a picture that only decorates. Give `width` and `height` as well: the browser then keeps the room free, and nothing jumps when the picture arrives.

::example media/image

Images load when they come near the screen. For the main picture of the first screen, set `priority: true`, so it starts at once. `sources` adds other formats or crops, and `srcSet` other sizes.

## Icons

The framework has no set of icons. `Icon` draws the paths you give it as lines, in the color of the text around it.

::example media/icons

## Carousel

A `Carousel` is a list that scrolls sideways and stops at its items, so it can be swiped before any script has run. The buttons and the dots are for people with a mouse or a keyboard.

::example media/carousel

With `autoplay` it moves on by itself. It waits while the pointer or the focus is on it, and it does not start for people who asked for less motion.

## Video and other pages

`Video` is the plain `<video>` of the browser. For your own controls, captions, and speeds there is a [player](/components/video) with an import of its own. `Embed` shows another page in an iframe and asks for a title, which screen readers need.

## Options

::components
