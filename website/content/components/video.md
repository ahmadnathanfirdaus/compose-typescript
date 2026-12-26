---
title: Video without controls
description: The picture and the state of a video, for a player that you draw yourself.
components: VideoSurface, AutoplayWhenVisible, MediaSessionControls
moved: VideoPlayer, SeekBar
---
These come from `compose-typescript/video`. A finished player with controls, captions, and speeds is the [VideoPlayer](ui:/components/video-player) of Compose UI.

## Your own controls

`rememberPlayerState()` plays, pauses, and tells the position in milliseconds. `VideoSurface` shows the picture and nothing else.

::example video/own-controls

`AutoplayWhenVisible` plays while the video is in view. It waits for a press when somebody asked for less motion or less data. `MediaSessionControls` puts the title and the buttons on the lock screen and on the keys of a keyboard.

## Options

::components

## In Compose UI

These were on this page in version 0.1. They have a look, so they belong to [Compose UI](ui:/) now.

::moved
