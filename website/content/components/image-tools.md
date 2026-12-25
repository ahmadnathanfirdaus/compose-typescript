---
title: Image tools
description: Cut out a part, choose a size, and look at pictures over the whole screen.
components: ImageCropper, ImageViewer, ImageQualityPicker
---
These come from `compose-typescript/image`. The pictures are worked on in the browser of the visitor, in a background worker. Nothing is uploaded.

## Crop and size

The cropper only knows the frame. `toOptions()` turns it into options for `processImage()`, which does the cutting. Below it, `ImageQualityPicker` says how large the whole photo would be at each choice.

::example image-tools/cropper

## Look

::example image-tools/viewer

For a photo that grows out of the page into the viewer, give both the same `sharedElement()` through `pictureModifier`.

## Options

::components
