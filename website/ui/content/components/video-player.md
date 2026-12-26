---
title: Video player
description: A video with controls, captions, and speeds, which also plays before any script runs.
components: VideoPlayer, SeekBar
looks: videoPlayer, seekBar
---
These come from `compose-typescript/ui/video`. The exported HTML has the plain player of the browser, so a video plays without JavaScript too.

::example video-player/clip

- Give a `poster`. iPhones show nothing without it until someone presses play.
- Give `width` and `height`, so the page does not jump.
- `rememberPlayerState()` is only needed when something else has to control the video or read its position. Times are in milliseconds.
- The controls always have the dark colors of the theme, because they lie on a picture.
- The words are English unless you pass `labels`. `VideoPlayerDefaults.labels` has all of them.

The guide about [video and audio](framework:/docs/media) has streams, recording, and pages with many players. For controls that you draw yourself, there is a [VideoSurface](framework:/components/video).

## Keyboard

| Key | What it does |
|---|---|
| Space, K | Play and pause |
| Left, right | Back and forward |
| J, L | Ten seconds back and forward |
| Up, down | Volume |
| M, C, F | Sound, captions, full screen |
| 0 to 9 | Go to a tenth of the video |
| Home, End | The start and the end |

The keys only work while the focus is in the player.

## Do and do not

do: Add `captions`. Many people watch without sound.
do: Set `preload: "none"` in a list with many videos.
not: Start a video with sound by itself. Browsers do not allow it either.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-of-component-everywhere).

::looks

## Options

::components
