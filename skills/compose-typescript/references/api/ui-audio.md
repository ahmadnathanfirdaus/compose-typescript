# compose-typescript/ui/audio

## Composables

```text
AudioPlayer(props)
AudioPlayer props: contentDescription: string; src?: string; sources?: readonly { src: string; type?: string }[]; playlist?: PlaylistState; player?: AudioPlayerState; variant?: "compact" | "full"; durationMs?: number | null; waveform?: readonly number[]; preload?: "none" | "metadata" | "auto"
AudioPlayer props: loop?: boolean; speeds?: readonly number[]; mediaInfo?: MediaInfo; labels?: Partial<AudioPlayerLabels>; modifier?; shape?; textStyle?; contentPadding?; colors?: { container?, content?, error?, indicator?, label?, track? }
AudioPlayer props: parts?: { artwork?, button?, controls?, playButton?, seekBar?, text?, time?, title? }
Waveform(p: { peaks: readonly number[]; color?: string; modifier? })
WaveformBar(p)
WaveformBar p: player: AudioPlayerState; label: string; positionText: (position: string, duration: string) => string; peaks: readonly number[]; durationMs?: number | null; restColor?: string; color?: string; modifier?; colors?: { indicator?, track? }
```

## Functions, classes, and constants

```text
AudioPlayerDefaults: labels
```

## Types

```text
type AudioPlayerColors = "container" | "content" | "label" | "track" | "indicator" | "error"
type AudioPlayerLabels: play: string; pause: string; replay: string; seek: string; position: (position: string, duration: string) => string; mute: string; unmute: string; volume: string; speed: string; next: string; previous: string; shuffle: string; repeat: Record<RepeatMode, string>; error: string
type AudioPlayerLabels: retry: string
type AudioPlayerParts = "button" | "playButton" | "seekBar" | "time" | "controls" | "artwork" | "title" | "text"
type WaveformProps: peaks: readonly number[]; color?: string; modifier?
```

Types of options that are written out above: AudioPlayerLook, AudioPlayerProps, WaveformBarLook, WaveformBarProps

Also here, and described in `compose-typescript/ui/video`: SeekBar, SeekBarColors, SeekBarDefaults, SeekBarLook, SeekBarProps
