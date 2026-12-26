# compose-typescript/video

## Composables

```text
AutoplayWhenVisible(options: { player: PlayerState; visiblePart?: number; enabled?: boolean })
MediaSessionControls(p: { player: PlaybackState; info?: MediaInfo; onNext?: () => void; onPrevious?: () => void })
VideoSurface(p)
VideoSurface p: player: PlayerState; src?: string; sources?: readonly VideoSource[]; contentDescription?: string; poster?: string; captions?: readonly VideoCaptions[]; loop?: boolean; preload?: "none" | "metadata" | "auto"; controls?: boolean; contentScale?: "contain" | "cover"
VideoSurface p: crossOrigin?: "anonymous" | "use-credentials"; streamAdapter?: StreamAdapter; ref?: ElementRef<HTMLVideoElement>; modifier?
```

## Composables that return a value

```text
rememberPlayerState(options?): PlayerState
rememberPlayerState options: startAtMs?: number; rememberPositionAs?: string; volume?: number; muted?: boolean; rate?: number; exclusiveSound?: boolean
rememberVideoRecorder(options?): VideoRecorderState
rememberVideoRecorder options: sound?: boolean; videoBitsPerSecond?: number; maxDurationMs?: number; fileName?: string; facing?: "back" | "front"; deviceId?: string; resolution?: Resolution
```

## Functions, classes, and constants

```text
PlaybackState = class (options?)
PlaybackState options: startAtMs?: number; rememberPositionAs?: string; volume?: number; muted?: boolean; rate?: number; exclusiveSound?: boolean
PlaybackState: isPlaying, isLoading, hasEnded, positionMs, smoothPositionMs, durationMs, isLive, bufferedMs, volume, isMuted, canSetVolume, rate, error, attempt, jumps, startsMuted
PlaybackState.play(): Promise<boolean>
PlaybackState.pause()
PlaybackState.togglePlaying()
PlaybackState.seekTo(positionMs: number)
PlaybackState.seekBy(deltaMs: number)
PlaybackState.setVolume(volume: number)
PlaybackState.setMuted(muted: boolean)
PlaybackState.toggleMuted()
PlaybackState.setRate(rate: number)
PlaybackState.retry()
PlaybackState.fail(kind: "decode" | "network" | "unknown" | "unsupported", cause?: unknown)
PlaybackState.clearError()
PlaybackState.connect(media: HTMLMediaElement): () => void
PlaybackState.openSource(mustLoad: boolean)
PlaybackState.continueWithNext()
PlayerState = class (options?)
PlayerState options: startAtMs?: number; rememberPositionAs?: string; volume?: number; muted?: boolean; rate?: number; exclusiveSound?: boolean
PlayerState: size, canUsePictureInPicture, isPictureInPicture, captionTracks, captionLanguage, captionLines, element, isPlaying, isLoading, hasEnded, positionMs, smoothPositionMs, durationMs, isLive, bufferedMs, volume, isMuted, canSetVolume, rate, error, attempt, jumps, startsMuted
PlayerState.setCaptionLanguage(language: string | null)
PlayerState.toggleCaptions()
PlayerState.setBrowserDrawsCaptions(value: boolean)
PlayerState.togglePictureInPicture(): Promise<void>
PlayerState.connect(media: HTMLVideoElement): () => void
PlayerState.play(): Promise<boolean>
PlayerState.pause()
PlayerState.togglePlaying()
PlayerState.seekTo(positionMs: number)
PlayerState.seekBy(deltaMs: number)
PlayerState.setVolume(volume: number)
PlayerState.setMuted(muted: boolean)
PlayerState.toggleMuted()
PlayerState.setRate(rate: number)
PlayerState.retry()
PlayerState.fail(kind: "decode" | "network" | "unknown" | "unsupported", cause?: unknown)
PlayerState.clearError()
PlayerState.openSource(mustLoad: boolean)
PlayerState.continueWithNext()
SEEK_STEP_MILLIS: 5000
VideoFileError = class (kind: "blocked" | "timeout" | "unreadable", options?: ErrorOptions)
VideoFileError: kind
VideoRecorderState = class (options, camera: CameraState, microphone: MicrophoneState)
VideoRecorderState options: sound?: boolean; videoBitsPerSecond?: number; maxDurationMs?: number; fileName?: string; facing?: "back" | "front"; deviceId?: string; resolution?: Resolution
VideoRecorderState: camera, microphone, isSupported, status, isRecording, isPaused, elapsedMs, remainingMs, result, error
VideoRecorderState.open(): Promise<boolean>
VideoRecorderState.switchCamera(): Promise<boolean>
VideoRecorderState.stop(): Promise<VideoRecording | null>
VideoRecorderState.start(): Promise<boolean>
VideoRecorderState.pause()
VideoRecorderState.resume()
VideoRecorderState.finish(): Promise<VideoRecording | null>
VideoRecorderState.cancel()
captureFrame(source: Blob | PlayerState, atMs?: number, options?): Promise<File>
captureFrame options: maxSide?: number; type?: "image/jpeg" | "image/webp" | "image/png"; quality?: number; fileName?: string; signal?: AbortSignal
checkVideo(file: File, limits?, options?: { signal?: AbortSignal }): Promise<VideoCheck>
checkVideo limits: maxDurationMs?: number; minDurationMs?: number; mustPlayHere?: boolean; maxBytes?: number; accept?: string | readonly string[]
formatMediaTime(millis: number | null): string
readVideoInfo(file: File, options?: { signal?: AbortSignal }): Promise<VideoInfo>
seekable(o): ModifierChain
seekable o: durationMs: number | null; positionMs: number; onSeek: (positionMs: number) => void; label: string; valueText: string; onScrub?: (positionMs: number | null) => void; onPoint?: (positionMs: number | null) => void
```

## Types

```text
type AutoplayWhenVisibleProps: player: PlayerState; visiblePart?: number; enabled?: boolean
type CaptionTrack: language: string; label: string
type MediaInfo: title: string; artist?: string; album?: string; artwork?: readonly { src: string; sizes?: string; type?: string }[]
type MediaSessionProps: player: PlaybackState; info?: MediaInfo; onNext?: () => void; onPrevious?: () => void
type PlaybackError: kind: "decode" | "network" | "unknown" | "unsupported"; message: string; cause?: unknown
type PlaybackErrorKind = "network" | "decode" | "unsupported" | "unknown"
type RecordingOptions: maxDurationMs?: number; fileName?: string
type RecordingStatus = "idle" | "starting" | "recording" | "paused" | "finishing" | "finished"
type StreamAdapter = (video: HTMLVideoElement, src: string, context: { /** Aborted when the video changes or leaves the page. Release everything then. */ signal: AbortSignal; onError: (kind: PlaybackErrorKind, cause?: unknown) => void; }) => void | Promise<void>
type VideoCaptions: src: string; srclang: string; label: string; default?: boolean
type VideoCheck: problem: "size" | "too-long" | "too-short" | "type" | "unplayable"; info: VideoInfo | null
type VideoFileErrorKind = "unreadable" | "timeout" | "blocked"
type VideoInfo: sizeBytes: number; type: string; durationMs: number | null; width: number | null; height: number | null; canPlay: boolean
type VideoProblem = FileProblem | "too-long" | "too-short" | "unplayable"
type VideoRecording: file: File; durationMs: number; width: number | null; height: number | null
type VideoSize: width: number; height: number
type VideoSource: src: string; type?: string
```

Types of options that are written out above: CaptureFrameOptions, PlaybackOptions, VideoLimits, VideoRecorderOptions, VideoSurfaceProps
