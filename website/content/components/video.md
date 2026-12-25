---
title: Video
description: A player with its own controls, and the parts to build another one.
components: VideoPlayer, VideoSurface, AutoplayWhenVisible, SeekBar, MediaSessionControls
---
These come from `compose-typescript/video`. The exported HTML has the plain player of the browser, so a video plays without JavaScript too.

## Player

`rememberPlayerState()` is only needed when something else has to control the video or read its position. Times are in milliseconds.

::example video/player

The words of the player are English unless you pass `labels`. `VideoPlayerDefaults.labels` has all of them.

## Your own controls

::example video/own-controls

## Options

::components
