---
title: Audio player
description: A player for songs and voice messages, and pictures of how loud a sound is.
components: AudioPlayer, Waveform, WaveformBar
looks: audioPlayer, waveformBar
---
These come from `compose-typescript/ui/audio`. Starting one player with sound pauses the other one that has sound.

::example audio-player/players

With `durationMs` and `waveform` the compact player shows everything without loading the file. That matters in a chat with a hundred voice messages.

It has no background, so it fits into a chat bubble. `colors: { container: Colors.surface }` with `contentPadding: 16` makes it a card.

## The picture

`computeWaveform()` has to read the whole file. Do it once, before uploading, and store the numbers next to the file.

::example audio-player/waveform

`WaveformBar` is the same picture as a seek bar. `rememberPlaylistState()` plays one track after the other. Recording is in the guide about [video and audio](framework:/docs/media).

## Keyboard

| Key | What it does |
|---|---|
| Tab | Goes through the buttons and to the seek bar |
| Arrow keys on the seek bar | Back and forward |

## Do and do not

do: Say in `contentDescription` what it is: "Voice message from Sari".
not: Load every file of a long list. Pass `durationMs`, and nothing is loaded before somebody presses play.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-of-component-everywhere).

::looks

## Options

::components
