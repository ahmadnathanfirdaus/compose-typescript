---
title: Image tools
description: Cut out a part of a picture, choose its size, and look at it over the whole screen.
components: ImageCropper, ImageViewer, ImageQualityPicker
looks: imageCropper, imageViewer, imageQualityPicker
---
These come from `compose-typescript/ui/image`. The pictures are worked on in the browser of the visitor, in a background worker. Nothing is uploaded.

## Crop and size

The cropper only knows the frame. `toOptions()` turns it into options for `processImage()`, which does the cutting. Below it, `ImageQualityPicker` says how large the whole photo would be at each choice.

::example image-tools/cropper

## Look

::example image-tools/viewer

For a photo that grows out of the page into the viewer, give both the same `sharedElement()` through `pictureModifier`.

What lies on a picture always has the dark colors of the theme, also what you pass as `actions`.

## Keyboard

| Key | What it does |
|---|---|
| Arrow keys in the cropper | Move the picture |
| `+`, `-` | Zoom |
| `[`, `]` | Turn it in the cropper |
| Arrow keys, Home, End in the viewer | Go to another picture |
| Escape | Closes the viewer |

## Do and do not

do: Describe every picture of the viewer in `contentDescription`.
do: Say how large a choice is. People with little data want to know.
not: Send the original when a smaller one is enough. A photo of a phone has several MB, and often the place where it was taken.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-of-component-everywhere).

::looks

## Options

::components
