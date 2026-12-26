# compose-typescript/ui/video

## Composables

```text
SeekBar(props)
SeekBar props: player: PlaybackState; label: string; positionText: (position: string, duration: string) => string; durationMs?: number | null; pointContent?: (positionMs: number) => void; modifier?; shape?; colors?: { buffered?, edge?, fill?, thumb?, track? }; parts?: { fill?, thumb?, track? }
VideoPlayer(props)
VideoPlayer props: contentDescription: string; player?: PlayerState; width?: number; height?: number; aspectRatio?: number; durationMs?: number | null; controls?: "own" | "native" | "none"; previews?: SeekPreviews; speeds?: readonly number[]
VideoPlayer props: autoplayWhenVisible?: boolean | Omit<AutoplayWhenVisibleProps, "player">; mediaInfo?: MediaInfo; endContent?: Content; labels?: Partial<VideoPlayerLabels>; modifier?; src?: string; sources?: readonly VideoSource[]; poster?: string; captions?: readonly VideoCaptions[]
VideoPlayer props: loop?: boolean; preload?: "none" | "metadata" | "auto"; contentScale?: "contain" | "cover"; crossOrigin?: "anonymous" | "use-credentials"; streamAdapter?: StreamAdapter; shape?; textStyle?; colors?: { container?, content?, controls?, indicator?, thumb?, track? }
VideoPlayer props: parts?: { button?, caption?, controls?, error?, playButton?, seekBar?, time? }
```

## Functions, classes, and constants

```text
SeekBarDefaults: colors, onPicture
VideoPlayerDefaults: labels
```

## Types

```text
type PreviewPicture: src: string; area: { x: number; y: number; width: number; height: number } | null
type SeekBarColors: track?: string; buffered?: string; fill?: string; thumb?: string; edge?: string
type SeekPreviews: src?: string; width?: number; height?: number; columns?: number; intervalMs?: number; count?: number; vtt?: string
type SpritePreviews: src: string; width: number; height: number; columns: number; intervalMs: number; count?: number
type VideoPlayerColors = "container" | "content" | "controls" | "track" | "indicator" | "thumb"
type VideoPlayerLabels: play: string; pause: string; replay: string; seek: string; position: (position: string, duration: string) => string; mute: string; unmute: string; volume: string; speed: string; captions: string; captionsOff: string; pictureInPicture: string; exitPictureInPicture: string
type VideoPlayerLabels: fullscreen: string; exitFullscreen: string; loading: string; live: string; retry: string; error: Record<PlaybackErrorKind, string>
type VideoPlayerParts = "controls" | "button" | "playButton" | "seekBar" | "time" | "caption" | "error"
type VttPreviews: vtt: string
```

Types of options that are written out above: SeekBarLook, SeekBarProps, VideoPlayerLook, VideoPlayerProps
