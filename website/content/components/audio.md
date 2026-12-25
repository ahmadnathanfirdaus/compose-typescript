---
title: Audio
description: Players for songs and voice messages, and pictures of sound.
components: AudioPlayer, Waveform, WaveformBar
---
These come from `compose-typescript/audio`. Starting one player with sound pauses the other one that has sound.

## Player

With `durationMs` and `waveform` the compact player shows everything without loading the file. That matters in a chat with a hundred voice messages.

::example audio/players

## The picture

`computeWaveform()` has to read the whole file. Do it once, before uploading, and store the numbers next to the file.

::example audio/waveform

`WaveformBar` is the same picture as a seek bar, and `rememberPlaylistState()` plays one track after the other. Recording is in the guide about [video and audio](/docs/media).

## Options

::components
